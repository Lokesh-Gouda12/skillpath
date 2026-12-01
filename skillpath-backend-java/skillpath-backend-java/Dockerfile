# ---- stage 1: compile the Java code ----
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY lib ./lib
COPY src ./src
RUN mkdir out && javac --release 17 -cp "lib/*" -sourcepath src/main/java -d out \
    src/main/java/com/skillpath/Main.java

# ---- stage 2: a small image that only runs it ----
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/out ./out
COPY lib ./lib
# keep memory small so it fits a free 512 MB instance
ENV JAVA_TOOL_OPTIONS="-Xmx300m"
EXPOSE 8000
# the hosting platform provides the PORT variable; the app reads it
CMD ["java", "-cp", "out:lib/*", "com.skillpath.Main"]
