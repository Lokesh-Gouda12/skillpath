#!/bin/sh
# Compiles the whole backend (needs JDK 17 or newer)
set -e
mkdir -p out
javac --release 17 -cp "lib/*" -sourcepath src/main/java -d out \
  src/main/java/com/skillpath/Main.java src/main/java/com/skillpath/SelfTest.java
echo "Build OK"
