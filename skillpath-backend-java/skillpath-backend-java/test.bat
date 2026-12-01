@echo off
REM Runs the built-in self tests
if not exist out\com\skillpath\SelfTest.class call build.bat
java -cp "out;lib/*" com.skillpath.SelfTest
