# AWS utils

## allow ssh

Manage SSH access on port 22 in an EC2 security group.

Usage: `./dist/bin/allow-ssh.js [add|a|remove|r] [groupId]`

- `add` (alias `a`) allows SSH from your current public IP. Running without arguments also runs `add`.
- `remove` (alias `r`) removes the SSH rules added by this tool.
- `--help` shows usage without looking up or changing a security group.

To target a specific group, pass its ID after the command, for example
`./dist/bin/allow-ssh.js add sg-0123456789abcdef0`. If you omit the ID, the
tool looks up the group named by `SSH_GROUP_NAME` (default `allow ssh`).

## list S3 buckets

list buckets and basic details

usage: `./dist/bin/ls-s3-buckets.js`
