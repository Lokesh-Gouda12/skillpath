@echo off
REM Compiles the whole backend (needs JDK 17 or newer)
if not exist out mkdir out
javac --release 17 -cp "lib/*" -sourcepath src\main\java -d out src\main\java\com\skillpath\Main.java src\main\java\com\skillpath\SelfTest.java
if errorlevel 1 (
  echo.
  echo BUILD FAILED - check the messages above. Is JDK 17+ installed?  Try: javac -version
  exit /b 1
)
echo Build OK
