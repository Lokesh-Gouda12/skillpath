package com.skillpath.db;

import com.skillpath.config.Config;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

/**
 * A small JDBC helper with a connection pool and transactions.
 *
 *  - query / queryOne / update / insert run one SQL statement with safe "?" parameters.
 *  - transaction(...) runs several statements as one all-or-nothing unit. It remembers the
 *    connection in a ThreadLocal so every call made inside it automatically joins the transaction.
 *  - Idle connections are tested before reuse, because cloud databases (Neon, Render) close
 *    connections that sit unused.
 */
public final class Database {
    /** Turns the current row of a ResultSet into a Java object. */
    @FunctionalInterface
    public interface RowMapper<T> {
        T map(ResultSet rs) throws SQLException;
    }

    private static final int MAX_CONNECTIONS = 10;

    private final String url;
    private final Properties props = new Properties();
    private final BlockingQueue<Connection> idle = new LinkedBlockingQueue<>();
    private final Semaphore permits = new Semaphore(MAX_CONNECTIONS);
    private final ThreadLocal<Connection> txConnection = new ThreadLocal<>();

    public Database(Config config) {
        this.url = config.jdbcUrl;
        if (!config.dbUser.isEmpty()) props.setProperty("user", config.dbUser);
        if (!config.dbPassword.isEmpty()) props.setProperty("password", config.dbPassword);
        try {
            Class.forName("org.h2.Driver");
            Class.forName("org.postgresql.Driver");
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException("A JDBC driver jar is missing from the lib folder", e);
        }
    }

    // ================================================================== connections
    private Connection acquire() throws SQLException {
        Connection inTx = txConnection.get();
        if (inTx != null) return inTx; // already inside a transaction on this thread

        try {
            if (!permits.tryAcquire(30, TimeUnit.SECONDS)) {
                throw new SQLException("Timed out waiting for a free database connection");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SQLException("Interrupted while waiting for a database connection", e);
        }
        try {
            Connection c;
            while ((c = idle.poll()) != null) {
                if (isUsable(c)) return c;
                closeQuietly(c);
            }
            return DriverManager.getConnection(url, props);
        } catch (SQLException | RuntimeException e) {
            permits.release();
            throw e;
        }
    }

    private void release(Connection c) {
        if (txConnection.get() == c) return; // the transaction will release it
        idle.offer(c);
        permits.release();
    }

    private static boolean isUsable(Connection c) {
        try {
            return !c.isClosed() && c.isValid(2);
        } catch (SQLException e) {
            return false;
        }
    }

    private static void closeQuietly(Connection c) {
        try {
            c.close();
        } catch (SQLException ignored) {
            // nothing useful to do
        }
    }

    // ================================================================== running SQL
    public <T> List<T> query(String sql, RowMapper<T> mapper, Object... args) {
        try {
            Connection c = acquire();
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                bind(ps, args);
                try (ResultSet rs = ps.executeQuery()) {
                    List<T> rows = new ArrayList<>();
                    while (rs.next()) rows.add(mapper.map(rs));
                    return rows;
                }
            } finally {
                release(c);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Query failed: " + sql, e);
        }
    }

    public <T> Optional<T> queryOne(String sql, RowMapper<T> mapper, Object... args) {
        List<T> rows = query(sql, mapper, args);
        return rows.isEmpty() ? Optional.empty() : Optional.ofNullable(rows.get(0));
    }

    /** Runs a SELECT that returns one number, e.g. SELECT COUNT(*) ... */
    public long count(String sql, Object... args) {
        return queryOne(sql, rs -> rs.getLong(1), args).orElse(0L);
    }

    public int update(String sql, Object... args) {
        try {
            Connection c = acquire();
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                bind(ps, args);
                return ps.executeUpdate();
            } finally {
                release(c);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Update failed: " + sql, e);
        }
    }

    /** Runs an INSERT and returns the new row's id. */
    public int insert(String sql, Object... args) {
        try {
            Connection c = acquire();
            try (PreparedStatement ps = c.prepareStatement(sql, new String[]{"id"})) {
                bind(ps, args);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    return keys.next() ? keys.getInt(1) : -1;
                }
            } finally {
                release(c);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Insert failed: " + sql, e);
        }
    }

    /** Runs a DDL statement such as CREATE TABLE. */
    public void execute(String sql) {
        try {
            Connection c = acquire();
            try (Statement st = c.createStatement()) {
                st.execute(sql);
            } finally {
                release(c);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Statement failed: " + sql, e);
        }
    }

    /** Builds "?, ?, ?" for an IN (...) list. */
    public static String placeholders(int n) {
        return String.join(", ", java.util.Collections.nCopies(n, "?"));
    }

    private static void bind(PreparedStatement ps, Object[] args) throws SQLException {
        for (int i = 0; i < args.length; i++) {
            ps.setObject(i + 1, args[i]);
        }
    }

    // ================================================================== transactions
    /** All statements inside 'work' succeed together or are rolled back together. */
    public <T> T transaction(Supplier<T> work) {
        if (txConnection.get() != null) return work.get(); // join the running transaction
        Connection c;
        try {
            c = acquire();
            c.setAutoCommit(false);
        } catch (SQLException e) {
            throw new DataAccessException("Could not start a transaction", e);
        }
        txConnection.set(c);
        try {
            T result = work.get();
            c.commit();
            return result;
        } catch (SQLException e) {
            rollbackQuietly(c);
            throw new DataAccessException("Commit failed", e);
        } catch (RuntimeException | Error e) {
            rollbackQuietly(c);
            throw e;
        } finally {
            txConnection.remove();
            try {
                c.setAutoCommit(true);
            } catch (SQLException ignored) {
                // connection will be discarded by isUsable() next time if it is broken
            }
            release(c);
        }
    }

    public void transaction(Runnable work) {
        transaction(() -> {
            work.run();
            return null;
        });
    }

    private static void rollbackQuietly(Connection c) {
        try {
            c.rollback();
        } catch (SQLException ignored) {
            // nothing useful to do
        }
    }
}
