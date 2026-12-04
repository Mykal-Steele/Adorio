# Sourced by /start.sh. Hosts that keep secrets in one mounted file (Cloud Run
# with Secret Manager) get them exported here. Hosts that set env vars directly
# have no file, and nothing changes.
ADORIO_ENV_FILE="${ADORIO_ENV_FILE:-/secrets/adorio/env}"
if [ -f "$ADORIO_ENV_FILE" ]; then
  set -a
  . "$ADORIO_ENV_FILE"
  set +a
fi
