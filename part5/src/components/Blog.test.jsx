import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, test, expect, vi } from 'vitest'
import Blog from './Blog'

describe('<Blog /> component', () => {
  const sampleBlog = {
    id: '5a422a851b54a676234d17f7',
    title: 'Component testing is done with react-testing-library',
    author: 'Full Stack Open',
    url: 'https://fullstackopen.com/en/part5/testing_react_apps',
    likes: 7,
    user: {
      id: '65f000000000000000000001',
      username: 'mluukkai',
      name: 'Matti Luukkainen',
    },
  }

  test('renders title and author by default, but not url or likes', () => {
    render(
      <Blog
        blog={sampleBlog}
        currentUser={null}
        onLike={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(
      screen.getByText(/Component testing is done with react-testing-library/i)
    ).toBeDefined()
    expect(screen.getByText(/Full Stack Open/i)).toBeDefined()
    expect(
      screen.queryByText('https://fullstackopen.com/en/part5/testing_react_apps')
    ).toBeNull()
    expect(screen.queryByText(/likes 7/i)).toBeNull()
  })

  test('shows url, likes, and creator when view button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <Blog
        blog={sampleBlog}
        currentUser={null}
        onLike={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    const viewButton = screen.getByRole('button', { name: /view/i })
    await user.click(viewButton)

    expect(
      screen.getByText('https://fullstackopen.com/en/part5/testing_react_apps')
    ).toBeDefined()
    expect(screen.getByText(/likes 7/i)).toBeDefined()
    expect(screen.getByText(/Matti Luukkainen/i)).toBeDefined()
  })

  test('calls onLike twice when like button is clicked twice', async () => {
    const user = userEvent.setup()
    const mockOnLike = vi.fn()

    render(
      <Blog
        blog={sampleBlog}
        currentUser={null}
        onLike={mockOnLike}
        onDelete={vi.fn()}
      />
    )

    await user.click(screen.getByRole('button', { name: /view/i }))
    const likeButton = screen.getByRole('button', { name: /^like$/i })

    await user.click(likeButton)
    await user.click(likeButton)

    expect(mockOnLike).toHaveBeenCalledTimes(2)
    expect(mockOnLike).toHaveBeenCalledWith(sampleBlog)
  })
})
