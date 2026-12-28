#!/usr/bin/env node
import { Command } from 'commander';
import { publicIpv4 } from 'public-ip';
import * as ec2rules from '../lib/ec2-security-groups.js';

const DESCRIPTION = 'allow incomming ssh from my ip';
const DEFAULT_SSH_GROUP_NAME = process.env.SSH_GROUP_NAME || 'allow ssh';

async function add(groupId: string) {
  const ip = await publicIpv4();
  console.log('adding rule to allow %s', ip);
  await ec2rules.allowIncomming(groupId, 'tcp', `${ip}/32`, 22, DESCRIPTION);
}

async function removeOld(groupId: string) {
  const rules = await ec2rules.getIncommingRules(groupId);

  const sshRules = (rules || []).filter((rule) => rule.FromPort === 22 && rule.ToPort === 22);

  const all = sshRules.map((rule) => {
    const ipRanges = rule.IpRanges || [];
    const ips = ipRanges.filter((range) => range.Description === DESCRIPTION);
    const removeRules = ips.map((ip) => {
      if (!ip.CidrIp) {
        return Promise.resolve();
      }
      console.log('removing rule for %s', ip.CidrIp);
      return ec2rules.removeIncomming(groupId, 'tcp', ip.CidrIp, 22, DESCRIPTION);
    });
    return Promise.all(removeRules);
  });
  await Promise.all(all);
}

async function resolveGroupId() {
  const groupId = await ec2rules.findGroupId(DEFAULT_SSH_GROUP_NAME);
  if (!groupId) {
    throw new Error('Failed to resolve group name to id');
  }
  console.log('resolved group "%s" to "%s"', DEFAULT_SSH_GROUP_NAME, groupId);
  return groupId;
}

async function perform(action: (id: string) => Promise<void>, groupId?: string) {
  const id = groupId ?? await resolveGroupId();
  if (!id.trim()) {
    throw new Error('Group ID cannot be empty');
  }
  await action(id);
  await ec2rules.dumpIncommingRules(id);
}

const program = new Command()
  .name('allow-ssh')
  .description('Manage SSH access in a security group. With no arguments, run add.')
  .allowExcessArguments(false);

program.command('add [groupId]')
  .alias('a')
  .description('Allow SSH from the current public IP')
  .action((groupId?: string) => perform(add, groupId));

program.command('remove [groupId]')
  .alias('r')
  .description('Remove SSH rules added by this tool')
  .action((groupId?: string) => perform(removeOld, groupId));

// A default subcommand would also treat misspelled commands as group IDs.
const args = process.argv.slice(2);
program.parseAsync(args.length ? args : ['add'], { from: 'user' })
  .catch((err: Error) => {
    console.error(err.message);
    process.exitCode = 1;
  });
