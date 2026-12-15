#!/bin/sh
set -eu
tools=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
revision=2c09d1a0755a8f180ca0a2f95fefffdc358523c9
git -C "$work" init -q
git -C "$work" fetch -q --depth 1 https://github.com/LeandroMelchiori/React-ToDoList.git "$revision"
git -C "$work" checkout -q --detach FETCH_HEAD
test "$(git -C "$work" rev-parse HEAD)" = "$revision"
git -C "$work" apply "$tools/subruta.patch"
cd "$work"
npm ci
npm run build -- --base=/modules/taskflow-lite/
python3 "$tools/package.py" "$work/dist"
