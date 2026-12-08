
FROM --platform=$TARGETOS/$TARGETARCH debian:trixie-slim

LABEL author="Antag0nisticWomble" maintainer="Antag0nisticWomble@gmail.com"
LABEL org.opencontainers.image.source="https://github.com/Antag0nisticWomble/rust-ferrite-test"
LABEL org.opencontainers.image.licenses="MIT"

ENV DEBIAN_FRONTEND=noninteractive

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
    && mkdir -p /node_modules \
    && npm install --prefix / ws \
    && useradd -d /home/container -m container \
    && rm -rf /var/lib/apt/lists/* /tmp/nodesource_setup.sh

ENV USER=container HOME=/home/container

USER container

WORKDIR /home/container

COPY --chown=container:container ./entrypoint.sh /entrypoint.sh
COPY --chown=container:container ./wrapper.js /wrapper.js

ENTRYPOINT ["/usr/bin/tini", "-g", "--"]
CMD ["/bin/bash", "/entrypoint.sh"]
