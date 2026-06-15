const API_URL = 'https://openlibrary.org/search.json'
const STORAGE_KEY = 'book-finder-recent'

const fallbackBooks = [
  {
    title: 'Clean Code',
    author_name: ['Robert C. Martin'],
    first_publish_year: 2008,
    subject: ['Software engineering', 'Programming'],
    cover_i: '',
    key: '/works/OL14900134W',
  },
  {
    title: 'The Pragmatic Programmer',
    author_name: ['Andrew Hunt', 'David Thomas'],
    first_publish_year: 1999,
    subject: ['Software development', 'Programming'],
    cover_i: '',
    key: '/works/OL15303392W',
  },
  {
    title: 'Designing Data-Intensive Applications',
    author_name: ['Martin Kleppmann'],
    first_publish_year: 2017,
    subject: ['Databases', 'Distributed systems'],
    cover_i: '',
    key: '/works/OL17938422W',
  },
]

const form = document.querySelector('#search-form')
const input = document.querySelector('#search-input')
const statusText = document.querySelector('#result-status')
const resultsGrid = document.querySelector('#results-grid')
const featureCard = document.querySelector('#feature-card')
const recentSearches = document.querySelector('#recent-searches')

function getRecentSearches() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
  } catch {
    return []
  }
}

function saveRecentSearch(query) {
  const normalized = query.trim()
  const next = [normalized, ...getRecentSearches().filter((item) => item !== normalized)].slice(0, 5)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  renderRecentSearches()
}

function formatYear(year) {
  if (!year) {
    return 'Unknown year'
  }

  return year
}

function getPoster(book) {
  return book.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-L.jpg` : ''
}

function getAuthors(book) {
  return book.author_name?.slice(0, 3).join(', ') || 'Unknown author'
}

function getSubjects(book) {
  return book.subject?.slice(0, 2).join(' / ') || 'Book'
}

function getBookUrl(book) {
  return book.key ? `https://openlibrary.org${book.key}` : 'https://openlibrary.org/'
}

function createPoster(book) {
  const poster = document.createElement('div')
  poster.className = getPoster(book) ? 'poster' : 'poster is-empty'

  if (getPoster(book)) {
    const image = document.createElement('img')
    image.src = getPoster(book)
    image.alt = `${book.title} cover`
    image.loading = 'lazy'
    poster.append(image)
  } else {
    poster.textContent = 'No cover'
  }

  return poster
}

function createMeta(book) {
  const meta = document.createElement('div')
  meta.className = 'meta-row'

  const genre = document.createElement('span')
  genre.className = 'pill'
  genre.textContent = getSubjects(book)

  const year = document.createElement('span')
  year.className = 'pill'
  year.textContent = formatYear(book.first_publish_year)

  const rating = document.createElement('span')
  rating.className = 'pill'
  rating.textContent = `${book.edition_count || 1} edition${book.edition_count === 1 ? '' : 's'}`

  meta.append(genre, year, rating)
  return meta
}

function renderFeature(book) {
  featureCard.replaceChildren()

  const body = document.createElement('div')
  body.className = 'feature-body'

  const title = document.createElement('h2')
  title.textContent = book.title

  const description = document.createElement('p')
  description.textContent = `${getAuthors(book)}. ${getSubjects(book)}. First published ${formatYear(
    book.first_publish_year,
  )}.`

  const link = document.createElement('a')
  link.href = getBookUrl(book)
  link.target = '_blank'
  link.rel = 'noreferrer'
  link.textContent = 'View source'

  body.append(title, createMeta(book), description, link)
  featureCard.append(createPoster(book), body)
}

function renderBookCard(book) {
  const card = document.createElement('article')
  card.className = 'book-card'

  const body = document.createElement('div')
  body.className = 'book-body'

  const title = document.createElement('h3')
  title.textContent = book.title

  const summary = document.createElement('p')
  summary.textContent = getAuthors(book)

  const link = document.createElement('a')
  link.href = getBookUrl(book)
  link.target = '_blank'
  link.rel = 'noreferrer'
  link.textContent = 'Open'

  body.append(title, createMeta(book), summary, link)
  card.append(createPoster(book), body)
  return card
}

function renderResults(books, sourceLabel = 'API') {
  resultsGrid.replaceChildren()

  if (!books.length) {
    const empty = document.createElement('div')
    empty.className = 'empty-state'
    empty.textContent = 'No books found.'
    resultsGrid.append(empty)
    featureCard.replaceChildren(empty.cloneNode(true))
    return
  }

  renderFeature(books[0])
  books.slice(1).forEach((book) => resultsGrid.append(renderBookCard(book)))
  statusText.textContent = `${books.length} results from ${sourceLabel}`
}

function renderRecentSearches() {
  recentSearches.replaceChildren()

  getRecentSearches().forEach((query) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = query
    button.addEventListener('click', () => {
      input.value = query
      searchBooks(query)
    })
    recentSearches.append(button)
  })
}

async function searchBooks(query) {
  const term = query.trim()

  if (!term) {
    statusText.textContent = 'Type a book title.'
    input.focus()
    return
  }

  statusText.textContent = 'Searching...'
  saveRecentSearch(term)

  const url = new URL(API_URL)
  url.searchParams.set('limit', '13')
  url.searchParams.set('q', term)

  try {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`)
    }

    const data = await response.json()
    renderResults(data.docs || [])
  } catch (error) {
    statusText.textContent = 'API unavailable. Showing saved sample data.'
    renderResults(fallbackBooks, 'fallback data')
    console.error(error)
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  searchBooks(input.value)
})

renderRecentSearches()
searchBooks(input.value)
