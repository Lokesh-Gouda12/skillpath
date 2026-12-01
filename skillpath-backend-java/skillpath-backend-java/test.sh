#!/bin/sh
# Runs the built-in self tests
[ -f out/com/skillpath/SelfTest.class ] || ./build.sh
exec java -cp "out:lib/*" com.skillpath.SelfTest
