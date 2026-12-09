const { test, describe, beforeEach, after } = require('node:test')
const assert = require('node:assert')
const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const Blog = require('../models/blog')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)
let authToken = ''
let otherUserToken = ''
let rootUser = null

beforeEach(async () => {
  await Blog.deleteMany({})
  await User.deleteMany({})

  const rootPasswordHash = await bcrypt.hash('secret123', 10)
  const user = new User({
    username: 'root',
    name: 'Superuser',
    passwordHash: rootPasswordHash,
  })
  rootUser = await user.save()

  const otherPasswordHash = await bcrypt.hash('othersecret123', 10)
  const otherUser = new User({
    username: 'otheruser',
    name: 'Other User',
    passwordHash: otherPasswordHash,
  })
  await otherUser.save()

  const blogsWithUser = helper.initialBlogs.map((blog) => ({
    ...blog,
    user: rootUser._id,
  }))
  await Blog.insertMany(blogsWithUser)

  const rootLogin = await api
    .post('/api/login')
    .send({ username: 'root', password: 'secret123' })
    .expect(200)
  authToken = rootLogin.body.token

  const otherLogin = await api
    .post('/api/login')
    .send({ username: 'otheruser', password: 'othersecret123' })
    .expect(200)
  otherUserToken = otherLogin.body.token
})

describe('when there are initially some blogs saved', () => {
  test('blogs are returned as json', async () => {
    await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/)
  })

  test('all blogs are returned', async () => {
    const response = await api.get('/api/blogs')
    assert.strictEqual(response.body.length, helper.initialBlogs.length)
  })

  test('unique identifier property of blog posts is named id', async () => {
    const response = await api.get('/api/blogs')
    const firstBlog = response.body[0]
    assert.ok(firstBlog.id)
    assert.strictEqual(firstBlog._id, undefined)
  })
})

describe('addition of a new blog', () => {
  test('fails with status code 401 if token is missing', async () => {
    const newBlog = {
      title: 'Unauthorized blog',
      author: 'Edsger W. Dijkstra',
      url: 'https://example.com/unauthorized',
      likes: 5,
    }

    const result = await api
      .post('/api/blogs')
      .send(newBlog)
      .expect(401)
      .expect('Content-Type', /application\/json/)

    assert.ok(result.body.error.includes('token missing'))

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('succeeds with valid data and Bearer token', async () => {
    const newBlog = {
      title: 'Canonical string reduction',
      author: 'Edsger W. Dijkstra',
      url: 'http://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD808.html',
      likes: 12,
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${authToken}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    assert.ok(response.body.user)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length + 1)

    const titles = blogsAtEnd.map((b) => b.title)
    assert.ok(titles.includes('Canonical string reduction'))
  })

  test('defaults likes property to 0 when missing from request', async () => {
    const newBlog = {
      title: 'Blog without likes property',
      author: 'Edsger W. Dijkstra',
      url: 'https://example.com/no-likes',
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${authToken}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.likes, 0)
  })

  test('fails with status code 400 if title is missing', async () => {
    const newBlog = {
      author: 'Edsger W. Dijkstra',
      url: 'https://example.com/missing-title',
      likes: 4,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${authToken}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status code 400 if url is missing', async () => {
    const newBlog = {
      title: 'Missing URL blog',
      author: 'Edsger W. Dijkstra',
      likes: 4,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${authToken}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })
})

describe('updating a blog', () => {
  test('succeeds with status code 200 and updates likes when id is valid', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToUpdate = blogsAtStart[0]
    const updatedLikes = blogToUpdate.likes + 10

    const response = await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send({ ...blogToUpdate, likes: updatedLikes })
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.likes, updatedLikes)

    const blogsAtEnd = await helper.blogsInDb()
    const updatedInDb = blogsAtEnd.find((b) => b.id === blogToUpdate.id)
    assert.strictEqual(updatedInDb.likes, updatedLikes)
  })

  test('fails with status code 404 if id does not exist', async () => {
    const missingId = await helper.nonExistingId()

    await api
      .put(`/api/blogs/${missingId}`)
      .send({ title: 'Non-existent blog', url: 'https://example.com', likes: 1 })
      .expect(404)
  })

  test('fails with status code 400 if id is invalid', async () => {
    const invalidId = '5a3d5da59070081a82a3445'

    await api
      .put(`/api/blogs/${invalidId}`)
      .send({ title: 'Invalid ID blog', url: 'https://example.com', likes: 1 })
      .expect(400)
  })
})

describe('deletion of a blog', () => {
  test('fails with status code 401 if token is missing', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToDelete = blogsAtStart[0]

    await api.delete(`/api/blogs/${blogToDelete.id}`).expect(401)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status code 401 if user is not the creator', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogCreatedByRoot = blogsAtStart[0]

    const result = await api
      .delete(`/api/blogs/${blogCreatedByRoot.id}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .expect(401)
      .expect('Content-Type', /application\/json/)

    assert.ok(result.body.error.includes('only the creator can delete a blog'))

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
    assert.ok(blogsAtEnd.some((b) => b.id === blogCreatedByRoot.id))
  })

  test('succeeds with status code 204 if id and token are valid', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToDelete = blogsAtStart[0]

    await api
      .delete(`/api/blogs/${blogToDelete.id}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(204)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length - 1)

    const ids = blogsAtEnd.map((b) => b.id)
    assert.ok(!ids.includes(blogToDelete.id))
  })

  test('fails with status code 404 if id does not exist', async () => {
    const missingId = await helper.nonExistingId()

    await api
      .delete(`/api/blogs/${missingId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(404)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status code 400 if id is invalid', async () => {
    const invalidId = '5a3d5da59070081a82a3445'

    await api
      .delete(`/api/blogs/${invalidId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })
})

after(async () => {
  await mongoose.connection.close()
})
