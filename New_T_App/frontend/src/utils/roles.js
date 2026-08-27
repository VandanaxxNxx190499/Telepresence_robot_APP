/**
 * Role definitions for telepresence sessions.
 * operator = laptop with robot control; viewer = mobile camera only.
 */

export const ROLES = {
  OPERATOR: 'operator',
  VIEWER: 'viewer',
};

export function isOperator(role) {
  return role === ROLES.OPERATOR;
}

export function isViewer(role) {
  return role === ROLES.VIEWER;
}
