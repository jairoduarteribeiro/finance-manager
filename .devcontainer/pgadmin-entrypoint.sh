#!/bin/sh
set -eu
python3 - <<'PY'
import json, os
with open('/tmp/servers.json', 'w') as f:
    json.dump({'Servers': {'1': {'Name': 'Development', 'Group': 'Servers', 'Host': 'db', 'Port': 5432, 'MaintenanceDB': os.environ['POSTGRES_DB'], 'Username': os.environ['POSTGRES_USER'], 'SSLMode': 'prefer'}}}, f)
PY
export PGADMIN_SERVER_JSON_FILE=/tmp/servers.json
exec /entrypoint.sh
