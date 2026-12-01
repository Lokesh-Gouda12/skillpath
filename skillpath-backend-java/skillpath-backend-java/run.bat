@echo off
REM Starts the backend on http://localhost:8000
if not exist out\com\skillpath\Main.class call build.bat
java -cp "out;lib/*" com.skillpath.Main
