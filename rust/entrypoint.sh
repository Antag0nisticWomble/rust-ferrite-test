#!/bin/bash

cd /home/container || exit 1

# Make internal Docker IP available to processes.
export INTERNAL_IP="$(ip route get 1 | awk '{print $(NF-2); exit}')"

# Update Rust New Engine.
if [ -z "${AUTO_UPDATE}" ] || [ "${AUTO_UPDATE}" = "1" ]; then
    echo "Updating Rust New Engine..."

    ./steamcmd/steamcmd.sh \
        +force_install_dir /home/container \
        +login anonymous \
        +app_update 258550 -beta new-engine \
        +quit || {
            echo "ERROR: Rust update failed."
            exit 1
        }
else
    echo "Skipping Rust update."
fi

# Replace Pelican startup variables.
MODIFIED_STARTUP=$(eval echo "$(echo "${STARTUP}" | sed \
    -e 's/{{/${/g' \
    -e 's/}}/}/g')")

echo ":/home/container$ ${MODIFIED_STARTUP}"

# Framework installation.
if [[ "${FRAMEWORK}" == "carbon" ]]; then

    echo "Updating Carbon..."

    curl -fSL \
        "https://github.com/CarbonCommunity/Carbon/releases/download/edge_3.0_build/Carbon.Linux.Debug.Ferrite.tar.gz" \
        -o /tmp/carbon.tar.gz || exit 1

    tar -xzf /tmp/carbon.tar.gz -C /home/container || exit 1
    rm -f /tmp/carbon.tar.gz

    export DOORSTOP_ENABLED=1
    export DOORSTOP_TARGET_ASSEMBLY="/home/container/carbon/managed/Carbon.Preloader.dll"

    MODIFIED_STARTUP="LD_PRELOAD=/home/container/libdoorstop.so ${MODIFIED_STARTUP}"

    echo "Carbon installation complete."

elif [[ "${OXIDE}" == "1" ]] || [[ "${FRAMEWORK}" == "oxide" ]]; then

    echo "Updating Oxide..."

    curl -fSL \
        "https://downloads.oxidemod.com/artifacts/Oxide.Rust/ferrite/Oxide.Rust-linux.zip" \
        -o /tmp/oxide.zip || exit 1

    unzip -o -q /tmp/oxide.zip -d /home/container || exit 1
    rm -f /tmp/oxide.zip

    echo "Oxide installation complete."

fi

# Rust library path.
export LD_LIBRARY_PATH="/home/container/RustDedicated_Data/Plugins/x86_64:/home/container${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}"

# Launch through the existing Node.js wrapper.
exec node /wrapper.js "${MODIFIED_STARTUP}"
