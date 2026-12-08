
FROM --platform=$TARGETOS/$TARGETARCH debian:trixie-slim

LABEL author="Antag0nisticWomble" maintainer="Antag0nisticWomble@gmail.com"
LABEL org.opencontainers.image.source="https://github.com/Antag0nisticWomble/rust-ferrite-test"
LABEL org.opencontainers.image.licenses="MIT"

ENV DEBIAN_FRONTEND=noninteractive

# Install system dependencies and Node.js
RUN dpkg --add-architecture i386 \
    && apt-get update \
    && apt-get install -y --no-install-recommends \
        lib32gcc-s1 \
        libgcc-s1 \
        lib32stdc++6 \
        unzip \
        curl \
        gnupg \
        ca-certificates \
        iproute2 \
        tzdata \
        libgdiplus \
        libsdl2-2.0-0:i386 \
        tini \
    && curl -fsSL https://deb.nodesource.com/setup_26.x -o /tmp/nodesource_setup.sh \
    && bash /tmp/nodesource_setup.sh \
    && apt-get update \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -f /tmp/nodesource_setup.sh \
    && rm -rf /var/lib/apt/lists/*

# Install the WebSocket dependency
# Use a separate working directory to avoid npm's idealTree error at /
RUN mkdir -p /opt/wrapper /tmp/npm-build \
    && cd /tmp/npm-build \
    && npm install --prefix /opt/wrapper --omit=dev ws \
    && rm -rf /tmp/npm-build

# Allow wrapper.js to resolve the ws package
ENV NODE_PATH=/opt/wrapper/node_modules

# Create the Pelican container user
RUN useradd -d /home/container -m container

ENV USER=container
ENV HOME=/home/container

# Copy custom startup files
COPY --chown=container:container entrypoint.sh /entrypoint.sh
COPY --chown=container:container wrapper.js /wrapper.js

RUN chmod +x /entrypoint.sh

USER container
WORKDIR /home/container

# Container process management
ENTRYPOINT ["/usr/bin/tini", "-g", "--"]
CMD ["/bin/bash", "/entrypoint.sh"]
