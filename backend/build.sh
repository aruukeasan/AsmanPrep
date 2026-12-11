#!/usr/bin/env bash
# Render runs this on every deploy (see render.yaml). Stop at the first error.
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input   # admin CSS/JS → staticfiles/
python manage.py migrate --no-input         # create/update database tables
python manage.py load_demo_data --if-empty  # demo content, only into an empty database
