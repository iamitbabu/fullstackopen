const dummy = (_blogs) => {
  return 1
}

const totalLikes = (blogs) => {
  return blogs.reduce((sum, blog) => sum + (blog.likes || 0), 0)
}

const favoriteBlog = (blogs) => {
  if (!Array.isArray(blogs) || blogs.length === 0) {
    return null
  }

  return blogs.reduce((favorite, current) =>
    current.likes > favorite.likes ? current : favorite
  )
}

const mostBlogs = (blogs) => {
  if (!Array.isArray(blogs) || blogs.length === 0) {
    return null
  }

  const countsByAuthor = blogs.reduce((acc, blog) => {
    acc[blog.author] = (acc[blog.author] || 0) + 1
    return acc
  }, {})

  return Object.entries(countsByAuthor).reduce(
    (top, [author, count]) => (count > top.blogs ? { author, blogs: count } : top),
    { author: '', blogs: -1 }
  )
}

const mostLikes = (blogs) => {
  if (!Array.isArray(blogs) || blogs.length === 0) {
    return null
  }

  const likesByAuthor = blogs.reduce((acc, blog) => {
    acc[blog.author] = (acc[blog.author] || 0) + (blog.likes || 0)
    return acc
  }, {})

  return Object.entries(likesByAuthor).reduce(
    (top, [author, likes]) => (likes > top.likes ? { author, likes } : top),
    { author: '', likes: -1 }
  )
}

module.exports = {
  dummy,
  totalLikes,
  favoriteBlog,
  mostBlogs,
  mostLikes,
}
