import test from 'node:test';
import assert from 'node:assert/strict';
import { assertHomeownerAccess, assertHomeownerIdAccess, requireAdminOrStaff } from './auth.js';

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  }
});

test('homeowners can access only their own homeowner records', () => {
  const response = createResponse();
  const ownAccess = assertHomeownerIdAccess({ jwtUser: { id: 12, role: 'homeowner' } }, response, '12');
  assert.equal(ownAccess, null);

  const deniedResponse = createResponse();
  const deniedAccess = assertHomeownerIdAccess({ jwtUser: { id: 12, role: 'homeowner' } }, deniedResponse, 13);
  assert.equal(deniedAccess, deniedResponse);
  assert.equal(deniedResponse.statusCode, 403);
});

test('admin and staff can access homeowner records', () => {
  for (const role of ['admin', 'staff']) {
    const response = createResponse();
    assert.equal(
      assertHomeownerIdAccess({ jwtUser: { id: 5, role } }, response, 12),
      null
    );
  }
});

test('homeowner record access rejects unauthenticated and unsupported users', () => {
  const unauthenticatedResponse = createResponse();
  assert.equal(assertHomeownerIdAccess({}, unauthenticatedResponse, 12), unauthenticatedResponse);
  assert.equal(unauthenticatedResponse.statusCode, 401);

  const unsupportedResponse = createResponse();
  assert.equal(
    assertHomeownerIdAccess({ jwtUser: { id: 5, role: 'guest' } }, unsupportedResponse, 12),
    unsupportedResponse
  );
  assert.equal(unsupportedResponse.statusCode, 403);
});

test('lot-based homeowner access rejects unsupported roles', async () => {
  const response = createResponse();
  assert.equal(
    await assertHomeownerAccess({ jwtUser: { id: 5, role: 'guest' } }, response, '12'),
    response
  );
  assert.equal(response.statusCode, 403);
});

test('admin-or-staff middleware rejects homeowners and passes authorized roles', () => {
  for (const role of ['admin', 'staff']) {
    let passed = false;
    const response = createResponse();
    requireAdminOrStaff({ jwtUser: { id: 5, role } }, response, () => {
      passed = true;
    });
    assert.equal(passed, true);
  }

  const response = createResponse();
  requireAdminOrStaff({ jwtUser: { id: 12, role: 'homeowner' } }, response, () => {
    assert.fail('Homeowner should not pass admin-or-staff middleware');
  });
  assert.equal(response.statusCode, 403);
});
