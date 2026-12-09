const { test, describe, beforeEach, after } = require('node:test')
const assert = require('node:assert')
const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)

describe('when there is initially one user in db', () => {
  beforeEach(async () => {
    await User.deleteMany({})

    const passwordHash = await bcrypt.hash('secret123', 10)
    const user = new User({
      username: 'root',
      name: 'Superuser',
      passwordHash,
    })

    await user.save()
  })

  test('creation succeeds with a fresh username', async () => {
    const usersAtStart = await helper.usersInDb()

    const newUser = {
      username: 'mluukkai',
      name: 'Matti Luukkainen',
      password: 'password123',
    }

    const response = await api
      .post('/api/users')
      .send(newUser)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.username, 'mluukkai')
    assert.strictEqual(response.body.name, 'Matti Luukkainen')
    assert.strictEqual(response.body.passwordHash, undefined)
    assert.ok(response.body.id)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)

    const usernames = usersAtEnd.map((u) => u.username)
    assert.ok(usernames.includes('mluukkai'))
  })

  test('fails with status code 400 if username is already taken', async () => {
    const usersAtStart = await helper.usersInDb()

    const duplicateUser = {
      username: 'root',
      name: 'Duplicate Root',
      password: 'anotherpassword',
    }

    const result = await api
      .post('/api/users')
      .send(duplicateUser)
      .expect(400)
      .expect('Content-Type', /application\/json/)

    assert.ok(result.body.error.includes('expected `username` to be unique'))

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('fails with status code 400 if username is shorter than 3 characters', async () => {
    const usersAtStart = await helper.usersInDb()

    const shortUsernameUser = {
      username: 'ab',
      name: 'Short Username',
      password: 'password123',
    }

    await api.post('/api/users').send(shortUsernameUser).expect(400)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('fails with status code 400 if username is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const missingUsernameUser = {
      name: 'No Username',
      password: 'password123',
    }

    await api.post('/api/users').send(missingUsernameUser).expect(400)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('fails with status code 400 if password is shorter than 3 characters', async () => {
    const usersAtStart = await helper.usersInDb()

    const shortPasswordUser = {
      username: 'validuser',
      name: 'Short Password',
      password: 'pw',
    }

    const result = await api
      .post('/api/users')
      .send(shortPasswordUser)
      .expect(400)
      .expect('Content-Type', /application\/json/)

    assert.ok(result.body.error.includes('at least 3 characters'))

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('fails with status code 400 if password is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const missingPasswordUser = {
      username: 'validuser2',
      name: 'Missing Password',
    }

    await api.post('/api/users').send(missingPasswordUser).expect(400)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })
})

after(async () => {
  await mongoose.connection.close()
})
