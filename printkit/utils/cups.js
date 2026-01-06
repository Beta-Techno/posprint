/**
 * CUPS submission utilities
 */

import { spawn } from 'child_process';
import crypto from 'crypto';

/**
 * Submit bytes to a CUPS queue
 */
export function submitToCups(queueName, bytes, options = {}) {
  return new Promise((resolve, reject) => {
    const args = ['-d', queueName, '-o', 'raw'];

    if (options.title) {
      args.push('-T', options.title);
    }

    if (options.copies && options.copies > 1) {
      args.push('-n', String(options.copies));
    }

    // Add stdin marker
    args.push('-');

    const lp = spawn('lp', args);

    let stdout = '';
    let stderr = '';

    lp.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    lp.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    lp.on('close', (code) => {
      if (code === 0) {
        // Parse job id from stdout
        // Format: "request id is QueueName-123 (1 file(s))"
        const match = stdout.match(/request id is ([\w-]+)/);
        const cupsJobId = match ? match[1] : null;

        resolve({
          success: true,
          cupsJobId,
          stdout: stdout.trim()
        });
      } else {
        reject(new Error(`lp failed (exit ${code}): ${stderr || stdout}`));
      }
    });

    lp.on('error', (err) => {
      reject(new Error(`Failed to spawn lp: ${err.message}`));
    });

    // Write bytes to stdin and close
    lp.stdin.write(bytes);
    lp.stdin.end();
  });
}

/**
 * Get CUPS queue status
 */
export function getCupsQueueStatus(queueName) {
  return new Promise((resolve, reject) => {
    const lpstat = spawn('lpstat', ['-p', queueName, '-l']);

    let stdout = '';
    let stderr = '';

    lpstat.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    lpstat.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    lpstat.on('close', (code) => {
      if (code === 0) {
        resolve({
          queue: queueName,
          status: stdout,
          available: stdout.includes('enabled')
        });
      } else {
        reject(new Error(`lpstat failed: ${stderr}`));
      }
    });
  });
}

/**
 * Hash bytes for audit trail
 */
export function hashBytes(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}
