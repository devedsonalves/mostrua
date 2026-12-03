# A MinIO deixou de publicar imagens no Docker Hub e no Quay; compilamos a versão aberta (AGPL) a partir do código oficial.
FROM golang:1.24-alpine AS build
RUN apk add --no-cache ca-certificates git
WORKDIR /src
ARG MINIO_RELEASE=RELEASE.2025-10-15T17-29-55Z
ADD https://codeload.github.com/minio/minio/tar.gz/refs/tags/${MINIO_RELEASE} /tmp/minio.tar.gz
RUN tar -xzf /tmp/minio.tar.gz --strip-components=1 && rm /tmp/minio.tar.gz
RUN CGO_ENABLED=0 go build -trimpath -ldflags='-s -w' -o /out/minio .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates && addgroup -S minio && adduser -S minio -G minio && mkdir /data && chown minio:minio /data
COPY --from=build /out/minio /usr/local/bin/minio
USER minio
EXPOSE 9000 9001
ENTRYPOINT ["minio"]
CMD ["server", "/data", "--console-address", ":9001"]
