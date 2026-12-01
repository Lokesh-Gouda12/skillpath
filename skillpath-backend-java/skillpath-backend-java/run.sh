#!/bin/sh
# Starts the backend on http://localhost:8000
[ -f out/com/skillpath/Main.class ] || ./build.sh
exec java -cp "out:lib/*" com.skillpath.Main
