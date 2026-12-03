#!/usr/bin/env bash
# Runs in CI after the emulator boots and before Maestro starts.
#
# A system "<app> isn't responding" dialog sits on top of the app under test, so Maestro sees the
# dialog instead of our screens and every flow fails. On the API 35 emulator (3 Dec 2026, run
# 47010162124) the launcher ("Quickstep") raised one shortly after boot: the emulator runner sends an
# unlock key press as soon as boot completes, before the launcher has a window to receive it.

set -u

# Stop the system from showing crash and "isn't responding" dialogs from now on; it ends the
# unresponsive app instead of asking.
adb shell settings put global hide_error_dialogs 1

# Close any such dialog that came up before the setting took effect, by stopping the app it is about.
# Android restarts the launcher on its own.
packages=$(adb shell dumpsys window windows | grep -o 'Application Not Responding: [A-Za-z0-9_.]*' | sed 's/.*: //' | sort -u)
for package in $packages; do
  echo "Closing the 'isn't responding' dialog for $package"
  adb shell am force-stop "$package"
done

exit 0
