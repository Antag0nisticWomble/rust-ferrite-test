
FROM        --platform=$TARGETOS/$TARGETARCH debian:trixie-slim

LABEL       author="Antag0nisticWomble" maintainer="Antag0nisticWomble@gmail.com"

LABEL       org.opencontainers.image.source="https://github.com/Antag0nisticWomble/rust-ferrite-test"
LABEL       org.opencontainers.image.licenses=MIT

ENV         DEBIAN_FRONTEND=noninteractive

RUN         dpkg --add-architecture i386 \
				&& apt update \
				&& apt upgrade -y \
				&& apt -y --no-install-recommends install ca-certificates curl lib32gcc-s1 libgcc-s1 libsdl2-2.0-0:i386 git wget
