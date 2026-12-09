import { test, expect, describe, beforeEach } from '@playwright/test'

const BACKEND_URL = 'http://localhost:3003'

describe('Blog app', () => {
  beforeEach(async ({ request }) => {
    await request.post(`${BACKEND_URL}/api/testing/reset`)
    await request.post(`${BACKEND_URL}/api/users`, {
      data: {
        name: 'Test User',
        username: 'testuser',
        password: 'secretpassword',
      },
    })
  })

  test('login form is shown by default', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Log in to application')).toBeVisible()
    await expect(page.getByLabel('username')).toBeVisible()
    await expect(page.getByLabel('password')).toBeVisible()
  })

  describe('when logged in', () => {
    beforeEach(async ({ page }) => {
      await page.goto('/')
      await page.getByLabel('username').fill('testuser')
      await page.getByLabel('password').fill('secretpassword')
      await page.getByRole('button', { name: /^login$/i }).click()
      await expect(page.getByText(/Test User logged in/i)).toBeVisible()
    })

    test('a new blog can be created and details/likes/remove work', async ({ page }) => {
      await page.getByRole('button', { name: /new blog/i }).click()
      await page.getByLabel('title:').fill('Playwright E2E Testing')
      await page.getByLabel('author:').fill('Jane Doe')
      await page.getByLabel('url:').fill('https://playwright.dev/')
      await page.getByRole('button', { name: /^create$/i }).click()

      const blogItem = page.locator('.blog', { hasText: 'Playwright E2E Testing Jane Doe' })
      await expect(blogItem).toBeVisible()

      await blogItem.getByRole('button', { name: /^view$/i }).click()
      await expect(blogItem.getByText('https://playwright.dev/')).toBeVisible()
      await expect(blogItem.getByText(/likes 0/i)).toBeVisible()

      await blogItem.getByRole('button', { name: /^like$/i }).click()
      await expect(blogItem.getByText(/likes 1/i)).toBeVisible()

      page.once('dialog', (dialog) => dialog.accept())
      await blogItem.getByRole('button', { name: /^remove$/i }).click()
      await expect(blogItem).toHaveCount(0)
    })
  })
})
