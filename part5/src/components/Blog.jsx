import { useState } from 'react'
import PropTypes from 'prop-types'

const Blog = ({ blog, currentUser, onLike, onDelete }) => {
  const [detailsVisible, setDetailsVisible] = useState(false)

  const blogStyle = {
    paddingTop: 10,
    paddingLeft: 2,
    border: 'solid',
    borderWidth: 1,
    marginBottom: 5,
  }

  const blogUserId =
    typeof blog.user === 'object' && blog.user !== null
      ? blog.user.id || blog.user._id
      : blog.user

  const canDelete =
    Boolean(currentUser) &&
    Boolean(blogUserId) &&
    String(blogUserId) === String(currentUser.id || '')

  const creatorName =
    typeof blog.user === 'object' && blog.user !== null
      ? blog.user.name || blog.user.username
      : ''

  return (
    <div style={blogStyle} className="blog">
      <div>
        <span>
          {blog.title} {blog.author}
        </span>
        <button
          type="button"
          onClick={() => setDetailsVisible((prev) => !prev)}
        >
          {detailsVisible ? 'hide' : 'view'}
        </button>
      </div>

      {detailsVisible && (
        <div className="blog-details">
          <div>{blog.url}</div>
          <div>
            likes {blog.likes}{' '}
            <button type="button" onClick={() => onLike(blog)}>
              like
            </button>
          </div>
          {creatorName && <div>{creatorName}</div>}
          {canDelete && (
            <button type="button" onClick={() => onDelete(blog)}>
              remove
            </button>
          )}
        </div>
      )}
    </div>
  )
}

Blog.propTypes = {
  blog: PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    author: PropTypes.string,
    url: PropTypes.string.isRequired,
    likes: PropTypes.number.isRequired,
    user: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        id: PropTypes.string,
        _id: PropTypes.string,
        username: PropTypes.string,
        name: PropTypes.string,
      }),
    ]),
  }).isRequired,
  currentUser: PropTypes.shape({
    id: PropTypes.string,
    username: PropTypes.string,
    name: PropTypes.string,
  }),
  onLike: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
}

export default Blog
