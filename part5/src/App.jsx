import { useState, useEffect, useRef } from 'react'
import Blog from './components/Blog'
import Togglable from './components/Togglable'
import blogService from './services/blogs'
import loginService from './services/login'

const STORAGE_KEY = 'loggedBlogappUser'

const App = () => {
  const [blogs, setBlogs] = useState([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState(null)
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [url, setUrl] = useState('')
  const [message, setMessage] = useState(null)

  const blogFormRef = useRef(null)

  useEffect(() => {
    blogService.getAll().then((initialBlogs) => {
      const sorted = [...initialBlogs].sort((a, b) => b.likes - a.likes)
      setBlogs(sorted)
    })
  }, [])

  useEffect(() => {
    const loggedUserJSON = window.localStorage.getItem(STORAGE_KEY)
    if (loggedUserJSON) {
      const savedUser = JSON.parse(loggedUserJSON)
      setUser(savedUser)
      blogService.setToken(savedUser.token)
    }
  }, [])

  const notify = (text) => {
    setMessage(text)
    setTimeout(() => {
      setMessage(null)
    }, 4000)
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    try {
      const loggedInUser = await loginService.login({ username, password })
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser))
      blogService.setToken(loggedInUser.token)
      setUser(loggedInUser)
      setUsername('')
      setPassword('')
      notify(`Welcome back, ${loggedInUser.name || loggedInUser.username}`)
    } catch {
      notify('Invalid username or password')
    }
  }

  const handleLogout = () => {
    window.localStorage.removeItem(STORAGE_KEY)
    blogService.setToken(null)
    setUser(null)
  }

  const handleCreateBlog = async (event) => {
    event.preventDefault()
    try {
      const createdBlog = await blogService.create({ title, author, url })
      const blogWithUser =
        typeof createdBlog.user === 'object' && createdBlog.user !== null
          ? createdBlog
          : {
              ...createdBlog,
              user: user
                ? { id: user.id, username: user.username, name: user.name }
                : createdBlog.user,
            }

      setBlogs((prev) => [...prev, blogWithUser].sort((a, b) => b.likes - a.likes))
      setTitle('')
      setAuthor('')
      setUrl('')
      blogFormRef.current?.toggleVisibility()
      notify(`Added "${createdBlog.title}" by ${createdBlog.author}`)
    } catch {
      notify('Failed to create blog (check fields and login status)')
    }
  }

  const handleLikeBlog = async (blog) => {
    const userId =
      typeof blog.user === 'object' && blog.user !== null
        ? blog.user.id || blog.user._id
        : blog.user

    const updatedPayload = {
      user: userId,
      likes: blog.likes + 1,
      author: blog.author,
      title: blog.title,
      url: blog.url,
    }

    try {
      const returnedBlog = await blogService.update(blog.id, updatedPayload)
      const mergedBlog = {
        ...returnedBlog,
        user: blog.user,
      }
      setBlogs((prev) =>
        prev
          .map((item) => (item.id === blog.id ? mergedBlog : item))
          .sort((a, b) => b.likes - a.likes)
      )
    } catch {
      notify('Failed to update blog likes')
    }
  }

  const handleDeleteBlog = async (blog) => {
    const confirmed = window.confirm(`Remove blog "${blog.title}" by ${blog.author}?`)
    if (!confirmed) {
      return
    }

    try {
      await blogService.remove(blog.id)
      setBlogs((prev) => prev.filter((item) => item.id !== blog.id))
      notify(`Removed "${blog.title}"`)
    } catch {
      notify('Failed to delete blog (only the creator can delete)')
    }
  }

  return (
    <div>
      <h2>Blogs</h2>
      {message && <p>{message}</p>}

      {user === null ? (
        <form onSubmit={handleLogin}>
          <h3>Log in to application</h3>
          <div>
            <label>
              username
              <input
                type="text"
                value={username}
                name="Username"
                onChange={({ target }) => setUsername(target.value)}
              />
            </label>
          </div>
          <div>
            <label>
              password
              <input
                type="password"
                value={password}
                name="Password"
                onChange={({ target }) => setPassword(target.value)}
              />
            </label>
          </div>
          <button type="submit">login</button>
        </form>
      ) : (
        <div>
          <p>
            {user.name || user.username} logged in{' '}
            <button type="button" onClick={handleLogout}>
              logout
            </button>
          </p>

          <Togglable buttonLabel="new blog" ref={blogFormRef}>
            <form onSubmit={handleCreateBlog}>
              <h3>create new</h3>
              <div>
                <label>
                  title:
                  <input
                    type="text"
                    value={title}
                    name="Title"
                    onChange={({ target }) => setTitle(target.value)}
                  />
                </label>
              </div>
              <div>
                <label>
                  author:
                  <input
                    type="text"
                    value={author}
                    name="Author"
                    onChange={({ target }) => setAuthor(target.value)}
                  />
                </label>
              </div>
              <div>
                <label>
                  url:
                  <input
                    type="text"
                    value={url}
                    name="Url"
                    onChange={({ target }) => setUrl(target.value)}
                  />
                </label>
              </div>
              <button type="submit">create</button>
            </form>
          </Togglable>
        </div>
      )}

      <div>
        {blogs.map((blog) => (
          <Blog
            key={blog.id}
            blog={blog}
            currentUser={user}
            onLike={handleLikeBlog}
            onDelete={handleDeleteBlog}
          />
        ))}
      </div>
    </div>
  )
}

export default App
