const request = require('supertest');
const app = require('../server');
const db = require('../db');

// Wipes all rows between tests — tables are preserved (schema stays)
function clearDb() {
  db.exec('DELETE FROM expenses; DELETE FROM users;');
}

// Creates a fresh agent (persistent cookie jar) with a registered+logged-in user
async function registerUser(username = 'testuser', password = 'password123') {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/register')
    .send({ username, password });
  if (res.status !== 200) {
    throw new Error(`Registration failed for "${username}": ${JSON.stringify(res.body)}`);
  }
  return { agent, user: res.body };
}

module.exports = { app, db, clearDb, registerUser };
