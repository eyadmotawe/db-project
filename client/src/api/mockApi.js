export class ApiError extends Error {
  constructor(message, status, fields = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

const ALLOWED_CATEGORIES = [
  'Science',
  'Art',
  'Religion',
  'History',
  'Geography',
];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function daysAgoIso(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isValidExpiry(expiry) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  return new Date(2000 + Number(match[2]), Number(match[1]), 1) > new Date();
}

function parseStrictNumber(value) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return Number.NaN;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return Number.NaN;
  }
  return Number(value);
}

function normalizeAuthors(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((name) => String(name).trim()).filter(Boolean))];
}

function validateCoverImageUrl(value) {
  if (value === undefined || value === null) {
    return { value: null, error: null };
  }
  if (typeof value !== 'string') {
    return { value: null, error: 'Cover image URL must be a string.' };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { value: null, error: null };
  }
  if (trimmed.length > 500) {
    return { value: null, error: 'Cover image URL must be 500 characters or fewer.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { value: null, error: 'Cover image URL must start with http:// or https://.' };
    }
    return { value: trimmed, error: null };
  } catch {
    return { value: null, error: 'Enter a valid http:// or https:// image URL.' };
  }
}

function validateBook(body, { requireStock = true } = {}) {
  const fields = {};
  const isbn = String(body.isbn ?? '').trim();
  const title = String(body.title ?? '').trim();
  const category = String(body.category ?? '');
  const authors = normalizeAuthors(body.authors);
  const publisherId = parseStrictNumber(body.publisher_id);
  const publicationYear = parseStrictNumber(body.publication_year);
  const price = parseStrictNumber(body.price);
  const stockQty = parseStrictNumber(body.stock_qty);
  const threshold = parseStrictNumber(body.threshold);
  const hasCoverImageUrl = Object.prototype.hasOwnProperty.call(body, 'cover_image_url');
  const { value: coverImageUrl, error: coverImageError } = validateCoverImageUrl(
    body.cover_image_url
  );

  if (!isbn) fields.isbn = 'ISBN is required.';
  if (!title) fields.title = 'Title is required.';
  if (!ALLOWED_CATEGORIES.includes(category)) fields.category = 'Choose a valid category.';
  if (!Number.isInteger(publicationYear) || publicationYear < 1 || publicationYear > 32767) {
    fields.publication_year = 'Enter a valid publication year.';
  }
  if (!Number.isInteger(publisherId) || publisherId < 1) {
    fields.publisher_id = 'Choose a publisher.';
  }
  if (!Number.isFinite(price) || price <= 0) {
    fields.price = 'Price must be greater than zero.';
  }
  if (requireStock && (!Number.isInteger(stockQty) || stockQty < 0)) {
    fields.stock_qty = 'Stock must be zero or greater.';
  }
  if (!Number.isInteger(threshold) || threshold < 0) {
    fields.threshold = 'Threshold must be zero or greater.';
  }
  if (authors.length === 0) fields.authors = 'Add at least one author.';
  if (coverImageError) fields.cover_image_url = coverImageError;

  return {
    fields,
    book: {
      isbn,
      title,
      category,
      authors,
      publisherId,
      publicationYear,
      price,
      stockQty,
      threshold,
      coverImageUrl,
      hasCoverImageUrl,
    },
  };
}

function createInitialState() {
  const users = [
    {
      user_id: 2,
      email: 'demo@bookbase.local',
      username: 'demo.user',
      role: 'customer',
      first_name: 'Demo',
      last_name: 'User',
      shipping_address: '24 Fouad St, Alexandria',
      phone: '+20 101 111 0002',
    },
    {
      user_id: 3,
      email: 'omar.hassan@example.com',
      username: 'omar.hassan',
      role: 'customer',
      first_name: 'Omar',
      last_name: 'Hassan',
      shipping_address: '15 Stanley Bridge Rd, Alexandria',
      phone: '+20 101 111 0003',
    },
    {
      user_id: 4,
      email: 'mona.kamal@example.com',
      username: 'mona.kamal',
      role: 'customer',
      first_name: 'Mona',
      last_name: 'Kamal',
      shipping_address: '8 Sporting Club St, Alexandria',
      phone: '+20 101 111 0004',
    },
    {
      user_id: 5,
      email: 'youssef.nabil@example.com',
      username: 'youssef.nabil',
      role: 'customer',
      first_name: 'Youssef',
      last_name: 'Nabil',
      shipping_address: '31 Smouha Blvd, Alexandria',
      phone: '+20 101 111 0005',
    },
    {
      user_id: 6,
      email: 'nadia.farid@example.com',
      username: 'nadia.farid',
      role: 'customer',
      first_name: 'Nadia',
      last_name: 'Farid',
      shipping_address: '42 Gleem Corniche, Alexandria',
      phone: '+20 101 111 0006',
    },
    {
      user_id: 7,
      email: 'karim.samir@example.com',
      username: 'karim.samir',
      role: 'customer',
      first_name: 'Karim',
      last_name: 'Samir',
      shipping_address: '19 Louran St, Alexandria',
      phone: '+20 101 111 0007',
    },
  ];

  const publishers = [
    {
      publisher_id: 1,
      name: "O'Reilly Media",
      publisher_address: '1005 Gravenstein Hwy N, Sebastopol, CA',
      phone: '+1 707 827 7000',
    },
    {
      publisher_id: 2,
      name: 'Penguin Classics',
      publisher_address: '20 Vauxhall Bridge Rd, London',
      phone: '+44 20 7139 3000',
    },
    {
      publisher_id: 3,
      name: 'Oxford University Press',
      publisher_address: 'Great Clarendon St, Oxford',
      phone: '+44 1865 556767',
    },
    {
      publisher_id: 4,
      name: 'Dar Al-Shorouk',
      publisher_address: '8 Sibawayh Al-Masry St, Nasr City, Cairo',
      phone: '+20 2 2402 3399',
    },
    {
      publisher_id: 5,
      name: 'National Geographic Books',
      publisher_address: '1145 17th St NW, Washington, DC',
      phone: '+1 800 647 5463',
    },
  ];

  const books = [
    {
      isbn: '978-0-13-468599-1',
      title: 'Effective Java',
      category: 'Science',
      publication_year: 2018,
      publisher_id: 1,
      price: 45.0,
      stock_qty: 20,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780134685991-L.jpg?default=false',
      authors: ['Joshua Bloch'],
    },
    {
      isbn: '978-0-26-203384-8',
      title: 'Introduction to Algorithms',
      category: 'Science',
      publication_year: 2022,
      publisher_id: 3,
      price: 80.0,
      stock_qty: 4,
      threshold: 10,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg?default=false',
      authors: ['Charles E. Leiserson', 'Ronald L. Rivest', 'Thomas H. Cormen'],
    },
    {
      isbn: '978-0-59-651774-8',
      title: 'JavaScript: The Good Parts',
      category: 'Science',
      publication_year: 2008,
      publisher_id: 1,
      price: 30.0,
      stock_qty: 15,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780596517748-L.jpg?default=false',
      authors: ['Douglas Crockford'],
    },
    {
      isbn: '978-0-13-235088-4',
      title: 'Clean Code',
      category: 'Science',
      publication_year: 2008,
      publisher_id: 1,
      price: 40.0,
      stock_qty: 25,
      threshold: 8,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg?default=false',
      authors: ['Robert C. Martin'],
    },
    {
      isbn: '978-0-71-484703-0',
      title: 'The Story of Art',
      category: 'Art',
      publication_year: 1995,
      publisher_id: 2,
      price: 55.0,
      stock_qty: 12,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780714832470-L.jpg?default=false',
      authors: ['E. H. Gombrich'],
    },
    {
      isbn: '978-0-50-020377-4',
      title: 'Ways of Seeing',
      category: 'Art',
      publication_year: 1972,
      publisher_id: 2,
      price: 22.0,
      stock_qty: 18,
      threshold: 6,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780140135152-L.jpg?default=false',
      authors: ['John Berger'],
    },
    {
      isbn: '978-0-87-099015-1',
      title: 'Egyptian Art Through the Ages',
      category: 'Art',
      publication_year: 2012,
      publisher_id: 4,
      price: 48.0,
      stock_qty: 3,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780870990151-L.jpg?default=false',
      authors: ['Salima Ikram'],
    },
    {
      isbn: '978-0-19-953595-8',
      title: "The World's Religions",
      category: 'Religion',
      publication_year: 2009,
      publisher_id: 3,
      price: 28.0,
      stock_qty: 20,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780061660184-L.jpg?default=false',
      authors: ['Huston Smith'],
    },
    {
      isbn: '978-0-14-044913-6',
      title: 'Comparative Theology',
      category: 'Religion',
      publication_year: 2011,
      publisher_id: 3,
      price: 32.0,
      stock_qty: 14,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780140449136-L.jpg?default=false',
      authors: ['Karen Armstrong'],
    },
    {
      isbn: '978-9-77-091234-5',
      title: 'History of Islamic Thought',
      category: 'Religion',
      publication_year: 2004,
      publisher_id: 4,
      price: 26.0,
      stock_qty: 16,
      threshold: 4,
      cover_image_url: null,
      authors: ['Majid Fakhry'],
    },
    {
      isbn: '978-0-06-231609-7',
      title: 'Sapiens',
      category: 'History',
      publication_year: 2015,
      publisher_id: 2,
      price: 24.0,
      stock_qty: 30,
      threshold: 10,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false',
      authors: ['Yuval Noah Harari'],
    },
    {
      isbn: '978-0-14-311159-7',
      title: 'The Silk Roads',
      category: 'History',
      publication_year: 2016,
      publisher_id: 2,
      price: 35.0,
      stock_qty: 11,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9780143111382-L.jpg?default=false',
      authors: ['Peter Frankopan'],
    },
    {
      isbn: '978-9-77-092345-6',
      title: 'Modern Egypt: A History',
      category: 'History',
      publication_year: 2007,
      publisher_id: 4,
      price: 30.0,
      stock_qty: 2,
      threshold: 8,
      cover_image_url: null,
      authors: ['Afaf Lutfi al-Sayyid Marsot'],
    },
    {
      isbn: '978-1-42-621740-1',
      title: 'Atlas of the World',
      category: 'Geography',
      publication_year: 2019,
      publisher_id: 5,
      price: 60.0,
      stock_qty: 9,
      threshold: 4,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9781426217401-L.jpg?default=false',
      authors: ['National Geographic Society'],
    },
    {
      isbn: '978-1-42-622001-2',
      title: 'Prisoners of Geography',
      category: 'Geography',
      publication_year: 2015,
      publisher_id: 5,
      price: 25.0,
      stock_qty: 18,
      threshold: 5,
      cover_image_url: 'https://covers.openlibrary.org/b/isbn/9781501121470-L.jpg?default=false',
      authors: ['Tim Marshall'],
    },
    {
      isbn: '978-1-42-622112-5',
      title: 'Nile Basin Geography',
      category: 'Geography',
      publication_year: 2020,
      publisher_id: 5,
      price: 38.0,
      stock_qty: 14,
      threshold: 5,
      cover_image_url: null,
      authors: ['National Geographic Society'],
    },
  ];

  const customerOrders = [
    {
      order_id: 1,
      user_id: 2,
      order_date: daysAgoIso(10),
      total_price: 330.0,
      items: [
        { isbn: '978-0-26-203384-8', quantity: 3, unit_price: 80.0 },
        { isbn: '978-0-13-468599-1', quantity: 2, unit_price: 45.0 },
      ],
    },
    {
      order_id: 2,
      user_id: 3,
      order_date: daysAgoIso(20),
      total_price: 270.0,
      items: [
        { isbn: '978-0-13-235088-4', quantity: 4, unit_price: 40.0 },
        { isbn: '978-0-71-484703-0', quantity: 2, unit_price: 55.0 },
      ],
    },
    {
      order_id: 3,
      user_id: 4,
      order_date: daysAgoIso(25),
      total_price: 228.0,
      items: [
        { isbn: '978-1-42-621740-1', quantity: 3, unit_price: 60.0 },
        { isbn: '978-0-06-231609-7', quantity: 2, unit_price: 24.0 },
      ],
    },
    {
      order_id: 4,
      user_id: 5,
      order_date: daysAgoIso(35),
      total_price: 182.0,
      items: [
        { isbn: '978-0-19-953595-8', quantity: 4, unit_price: 28.0 },
        { isbn: '978-0-14-311159-7', quantity: 2, unit_price: 35.0 },
      ],
    },
    {
      order_id: 5,
      user_id: 6,
      order_date: daysAgoIso(45),
      total_price: 134.0,
      items: [
        { isbn: '978-0-59-651774-8', quantity: 3, unit_price: 30.0 },
        { isbn: '978-0-50-020377-4', quantity: 2, unit_price: 22.0 },
      ],
    },
    {
      order_id: 6,
      user_id: 7,
      order_date: daysAgoIso(50),
      total_price: 50.0,
      items: [{ isbn: '978-1-42-622001-2', quantity: 2, unit_price: 25.0 }],
    },
    {
      order_id: 7,
      user_id: 2,
      order_date: daysAgoIso(15),
      total_price: 266.0,
      items: [
        { isbn: '978-0-87-099015-1', quantity: 1, unit_price: 48.0 },
        { isbn: '978-0-14-044913-6', quantity: 2, unit_price: 32.0 },
        { isbn: '978-9-77-091234-5', quantity: 1, unit_price: 26.0 },
        { isbn: '978-9-77-092345-6', quantity: 3, unit_price: 30.0 },
        { isbn: '978-1-42-622112-5', quantity: 1, unit_price: 38.0 },
      ],
    },
    {
      order_id: 8,
      user_id: 7,
      order_date: daysAgoIso(120),
      total_price: 400.0,
      items: [{ isbn: '978-0-26-203384-8', quantity: 5, unit_price: 80.0 }],
    },
  ];

  const publisherOrders = [
    {
      order_id: 1,
      isbn: '978-0-26-203384-8',
      quantity: 50,
      order_date: daysAgoIso(5),
      status: 'Pending',
    },
    {
      order_id: 2,
      isbn: '978-0-87-099015-1',
      quantity: 50,
      order_date: daysAgoIso(4),
      status: 'Pending',
    },
    {
      order_id: 3,
      isbn: '978-9-77-092345-6',
      quantity: 50,
      order_date: daysAgoIso(2),
      status: 'Pending',
    },
    {
      order_id: 4,
      isbn: '978-0-26-203384-8',
      quantity: 50,
      order_date: daysAgoIso(40),
      status: 'Confirmed',
    },
    {
      order_id: 5,
      isbn: '978-0-13-468599-1',
      quantity: 50,
      order_date: daysAgoIso(60),
      status: 'Confirmed',
    },
  ];

  return {
    users,
    publishers,
    books,
    cartItems: [],
    customerOrders,
    publisherOrders,
    nextPublisherId: 6,
    nextCustomerOrderId: 9,
    nextPublisherOrderId: 6,
  };
}

let state = createInitialState();

export function resetMockState() {
  state = createInitialState();
}

export function getDemoUser() {
  return { ...state.users[0] };
}

function getPublisher(publisherId) {
  return state.publishers.find((p) => p.publisher_id === Number(publisherId)) || null;
}

function enrichBook(book) {
  const publisher = getPublisher(book.publisher_id);
  return {
    isbn: book.isbn,
    title: book.title,
    category: book.category,
    publication_year: book.publication_year,
    publisher_id: book.publisher_id,
    publisher_name: publisher?.name || 'Unknown Publisher',
    publisher_address: publisher?.publisher_address || '',
    price: Number(book.price),
    stock_qty: Number(book.stock_qty),
    threshold: Number(book.threshold),
    cover_image_url: book.cover_image_url || null,
    available: Number(book.stock_qty) > 0,
    authors: [...book.authors],
  };
}

function enrichPublisherOrder(order) {
  const book = state.books.find((b) => b.isbn === order.isbn);
  const publisher = book ? getPublisher(book.publisher_id) : null;
  return {
    order_id: order.order_id,
    isbn: order.isbn,
    title: book?.title || order.isbn,
    publisher_id: book?.publisher_id ?? null,
    publisher_name: publisher?.name || 'Unknown Publisher',
    quantity: order.quantity,
    order_date: order.order_date,
    status: order.status,
    stock_qty: book?.stock_qty ?? 0,
    threshold: book?.threshold ?? 0,
  };
}

function maybeTriggerReplenishment(book, oldStockQty) {
  if (
    book.stock_qty < oldStockQty &&
    oldStockQty >= book.threshold &&
    book.stock_qty < book.threshold
  ) {
    state.publisherOrders.push({
      order_id: state.nextPublisherOrderId++,
      isbn: book.isbn,
      quantity: 50,
      order_date: new Date().toISOString(),
      status: 'Pending',
    });
    return true;
  }
  return false;
}

function parseJsonBody(rawBody) {
  if (rawBody === undefined || rawBody === null || rawBody === '') {
    return {};
  }
  if (typeof rawBody === 'string') {
    return JSON.parse(rawBody);
  }
  return rawBody;
}

export async function mockApiFetch(rawPath, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const body = parseJsonBody(options.body);
  const url = new URL(rawPath, 'http://localhost');
  const pathname = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
  const query = url.searchParams;

  // Profile
  if (pathname === '/profile' && method === 'GET') {
    return { user: getDemoUser() };
  }

  if (pathname === '/profile' && method === 'PUT') {
    const editable = [
      'username',
      'email',
      'first_name',
      'last_name',
      'shipping_address',
      'phone',
    ];
    const current = state.users[0];
    for (const field of editable) {
      if (typeof body[field] === 'string' && body[field].trim()) {
        current[field] =
          field === 'email' ? body[field].trim().toLowerCase() : body[field].trim();
      }
    }
    return { user: getDemoUser() };
  }

  // Publishers
  if (pathname === '/publishers' && method === 'GET') {
    return [...state.publishers]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => ({ ...p }));
  }

  if (pathname === '/publishers' && method === 'POST') {
    const { name, publisher_address, phone } = body;
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof publisher_address !== 'string' ||
      !publisher_address.trim() ||
      typeof phone !== 'string' ||
      !phone.trim()
    ) {
      throw new ApiError('Name, address, and phone are required.', 400, {
        name: 'Required',
        publisher_address: 'Required',
        phone: 'Required',
      });
    }
    const trimmedName = name.trim();
    if (
      state.publishers.some(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      throw new ApiError(
        'A record with one of these unique values already exists.',
        409
      );
    }
    const created = {
      publisher_id: state.nextPublisherId++,
      name: trimmedName,
      publisher_address: publisher_address.trim(),
      phone: phone.trim(),
    };
    state.publishers.push(created);
    return { ...created };
  }

  // Books
  if (pathname === '/books' && method === 'GET') {
    const q = (query.get('q') || '').trim().toLowerCase();
    const isbn = (query.get('isbn') || '').trim().toLowerCase();
    const title = (query.get('title') || '').trim().toLowerCase();
    const category = (query.get('category') || '').trim();
    const author = (query.get('author') || '').trim().toLowerCase();
    const publisher = (query.get('publisher') || '').trim().toLowerCase();

    if (category && !ALLOWED_CATEGORIES.includes(category)) {
      throw new ApiError('Invalid book category.', 400);
    }

    return state.books
      .map(enrichBook)
      .filter((book) => {
        if (q) {
          const matchesQ =
            book.isbn.toLowerCase().includes(q) ||
            book.title.toLowerCase().includes(q) ||
            book.category.toLowerCase().includes(q) ||
            book.publisher_name.toLowerCase().includes(q) ||
            book.authors.some((a) => a.toLowerCase().includes(q));
          if (!matchesQ) return false;
        }
        if (isbn && !book.isbn.toLowerCase().includes(isbn)) return false;
        if (title && !book.title.toLowerCase().includes(title)) return false;
        if (category && book.category !== category) return false;
        if (author && !book.authors.some((a) => a.toLowerCase().includes(author))) {
          return false;
        }
        if (
          publisher &&
          !book.publisher_name.toLowerCase().includes(publisher) &&
          String(book.publisher_id) !== publisher
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  if (pathname === '/books' && method === 'POST') {
    const { fields, book } = validateBook(body);
    if (Object.keys(fields).length) {
      throw new ApiError('Please correct the book details.', 400, fields);
    }
    if (!getPublisher(book.publisherId)) {
      throw new ApiError('Selected publisher does not exist.', 400, {
        publisher_id: 'Choose an existing publisher.',
      });
    }
    if (state.books.some((b) => b.isbn === book.isbn)) {
      throw new ApiError(
        'A record with one of these unique values already exists.',
        409
      );
    }
    state.books.push({
      isbn: book.isbn,
      title: book.title,
      category: book.category,
      publication_year: book.publicationYear,
      publisher_id: book.publisherId,
      price: book.price,
      stock_qty: book.stockQty,
      threshold: book.threshold,
      cover_image_url: book.coverImageUrl,
      authors: book.authors,
    });
    return { message: 'Book created successfully.', isbn: book.isbn };
  }

  const bookStockMatch = /^\/books\/([^/]+)\/stock$/.exec(pathname);
  if (bookStockMatch && method === 'PATCH') {
    const isbn = decodeURIComponent(bookStockMatch[1]);
    const stockQty = parseStrictNumber(body.stock_qty);
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      throw new ApiError('Stock quantity must be a non-negative integer.', 400, {
        stock_qty: 'Enter zero or a positive whole number.',
      });
    }
    const existing = state.books.find((b) => b.isbn === isbn);
    if (!existing) {
      throw new ApiError('Book not found.', 404);
    }
    const oldStockQty = existing.stock_qty;
    existing.stock_qty = stockQty;
    const replenishmentTriggered = maybeTriggerReplenishment(existing, oldStockQty);
    return {
      message: replenishmentTriggered
        ? 'Stock updated. Automatic replenishment order created (+50 copies).'
        : 'Stock updated successfully.',
      isbn,
      stock_qty: stockQty,
      threshold: existing.threshold,
      replenishment_triggered: replenishmentTriggered,
    };
  }

  const bookMatch = /^\/books\/([^/]+)$/.exec(pathname);
  if (bookMatch && method === 'GET') {
    const isbn = decodeURIComponent(bookMatch[1]);
    const existing = state.books.find((b) => b.isbn === isbn);
    if (!existing) {
      throw new ApiError('Book not found.', 404);
    }
    return enrichBook(existing);
  }

  if (bookMatch && method === 'PUT') {
    const isbn = decodeURIComponent(bookMatch[1]);
    const { fields, book } = validateBook({ ...body, isbn }, { requireStock: false });
    if (Object.keys(fields).length) {
      throw new ApiError('Please correct the book details.', 400, fields);
    }
    const existing = state.books.find((b) => b.isbn === isbn);
    if (!existing) {
      throw new ApiError('Book not found.', 404);
    }
    if (!getPublisher(book.publisherId)) {
      throw new ApiError('Selected publisher does not exist.', 400);
    }
    existing.title = book.title;
    existing.category = book.category;
    existing.publication_year = book.publicationYear;
    existing.publisher_id = book.publisherId;
    existing.price = book.price;
    existing.threshold = book.threshold;
    existing.authors = book.authors;
    if (book.hasCoverImageUrl) {
      existing.cover_image_url = book.coverImageUrl;
    }
    return { message: 'Book updated successfully.' };
  }

  // Cart & Customer Orders
  if (pathname === '/cart' && method === 'GET') {
    const items = [];
    let total = 0;
    for (const entry of state.cartItems) {
      const book = state.books.find((b) => b.isbn === entry.isbn);
      if (!book) continue;
      const unit_price = Number(book.price);
      const subtotal = Number((entry.quantity * unit_price).toFixed(2));
      total += subtotal;
      items.push({
        isbn: book.isbn,
        title: book.title,
        quantity: entry.quantity,
        unit_price,
        subtotal,
        stock_qty: book.stock_qty,
      });
    }
    return { items, total: Number(total.toFixed(2)) };
  }

  if (pathname === '/cart' && method === 'POST') {
    const { isbn, quantity = 1 } = body;
    if (typeof isbn !== 'string' || isbn.trim() === '') {
      throw new ApiError('isbn is required', 400);
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ApiError('quantity must be a positive integer', 400, {
        quantity: 'must be a positive integer',
      });
    }
    const book = state.books.find((b) => b.isbn === isbn);
    if (!book) {
      throw new ApiError('this book does not exist', 400);
    }
    const existing = state.cartItems.find((item) => item.isbn === isbn);
    const currentQty = existing ? existing.quantity : 0;
    if (book.stock_qty < currentQty + quantity) {
      throw new ApiError('Not enough copies are available', 400);
    }
    if (existing) {
      existing.quantity += quantity;
    } else {
      state.cartItems.push({ isbn, quantity });
    }
    return { cart_id: 1, isbn, quantity_added: quantity };
  }

  if (pathname === '/cart/checkout' && method === 'POST') {
    const { card_number, expiry_date } = body;
    if (
      typeof card_number !== 'string' ||
      !/^\d{13,19}$/.test(card_number.replace(/\s/g, ''))
    ) {
      throw new ApiError('Invalid card number', 400, {
        card_number: 'must be 13-19 digits',
      });
    }
    if (typeof expiry_date !== 'string' || !isValidExpiry(expiry_date)) {
      throw new ApiError('Invalid expiry date', 400, {
        expiry_date: 'must be a valid future date',
      });
    }
    if (state.cartItems.length === 0) {
      throw new ApiError('Your cart is empty', 400);
    }

    const lineItems = [];
    let total = 0;
    for (const entry of state.cartItems) {
      const book = state.books.find((b) => b.isbn === entry.isbn);
      if (!book || book.stock_qty < entry.quantity) {
        throw new ApiError(
          `not enough copies of ${book?.title || entry.isbn} in stock`,
          400
        );
      }
      const price = Number(book.price);
      total += entry.quantity * price;
      lineItems.push({ book, quantity: entry.quantity, unit_price: price });
    }

    const order_id = state.nextCustomerOrderId++;
    state.customerOrders.push({
      order_id,
      user_id: state.users[0].user_id,
      order_date: new Date().toISOString(),
      total_price: Number(total.toFixed(2)),
      items: lineItems.map((line) => ({
        isbn: line.book.isbn,
        quantity: line.quantity,
        unit_price: line.unit_price,
      })),
    });

    for (const line of lineItems) {
      const oldStockQty = line.book.stock_qty;
      line.book.stock_qty -= line.quantity;
      maybeTriggerReplenishment(line.book, oldStockQty);
    }

    state.cartItems = [];
    return { order_id };
  }

  if (pathname === '/cart/orders' && method === 'GET') {
    const userId = state.users[0].user_id;
    return state.customerOrders
      .filter((order) => order.user_id === userId)
      .sort(
        (a, b) =>
          new Date(b.order_date).getTime() - new Date(a.order_date).getTime() ||
          b.order_id - a.order_id
      )
      .map((order) => ({
        order_id: order.order_id,
        order_date: order.order_date,
        total_price: Number(order.total_price),
        items: order.items.map((item) => {
          const book = state.books.find((b) => b.isbn === item.isbn);
          return {
            isbn: item.isbn,
            title: book?.title || item.isbn,
            quantity: item.quantity,
            unit_price: Number(item.unit_price),
          };
        }),
      }));
  }

  const cartItemMatch = /^\/cart\/([^/]+)$/.exec(pathname);
  if (cartItemMatch && method === 'PATCH') {
    const isbn = decodeURIComponent(cartItemMatch[1]);
    const quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ApiError('quantity must be a positive integer', 400, {
        quantity: 'must be a positive integer',
      });
    }
    const existing = state.cartItems.find((item) => item.isbn === isbn);
    if (!existing) {
      throw new ApiError('you did not add this book to cart before.', 404);
    }
    const book = state.books.find((b) => b.isbn === isbn);
    if (!book || book.stock_qty < quantity) {
      throw new ApiError('not enough copies in stock', 400);
    }
    existing.quantity = quantity;
    return { message: 'Cart updated' };
  }

  if (cartItemMatch && method === 'DELETE') {
    const isbn = decodeURIComponent(cartItemMatch[1]);
    const index = state.cartItems.findIndex((item) => item.isbn === isbn);
    if (index === -1) {
      throw new ApiError('Item not in cart', 404);
    }
    state.cartItems.splice(index, 1);
    return { message: 'Item removed' };
  }

  // Publisher Orders
  if (pathname === '/publisher-orders' && method === 'GET') {
    const rawStatus = (query.get('status') || '').trim();
    if (rawStatus && rawStatus !== 'Pending' && rawStatus !== 'Confirmed') {
      throw new ApiError(
        "Invalid status filter. Use 'Pending' or 'Confirmed'.",
        400
      );
    }
    return state.publisherOrders
      .filter((order) => !rawStatus || order.status === rawStatus)
      .sort((a, b) => {
        const pendingDiff =
          (b.status === 'Pending' ? 1 : 0) - (a.status === 'Pending' ? 1 : 0);
        if (pendingDiff !== 0) return pendingDiff;
        const dateDiff =
          new Date(b.order_date).getTime() - new Date(a.order_date).getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.order_id - a.order_id;
      })
      .map(enrichPublisherOrder);
  }

  const confirmOrderMatch = /^\/publisher-orders\/([^/]+)\/confirm$/.exec(pathname);
  if (confirmOrderMatch && method === 'PATCH') {
    const rawId = confirmOrderMatch[1].trim();
    const orderId = Number(rawId);
    if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(orderId) || orderId < 1) {
      throw new ApiError('Invalid publisher order ID.', 400);
    }
    const order = state.publisherOrders.find((o) => o.order_id === orderId);
    if (!order) {
      throw new ApiError('Publisher order not found.', 404);
    }
    if (order.status === 'Confirmed') {
      throw new ApiError('Publisher order is already confirmed.', 409);
    }
    order.status = 'Confirmed';
    const book = state.books.find((b) => b.isbn === order.isbn);
    if (book) {
      book.stock_qty += order.quantity;
    }
    return {
      message: 'Publisher order confirmed and stock updated.',
      order: enrichPublisherOrder(order),
    };
  }

  // Reports
  if (pathname === '/reports/dashboard-summary' && method === 'GET') {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentOrders = state.customerOrders.filter(
      (order) => new Date(order.order_date).getTime() >= thirtyDaysAgo
    );
    let booksSold30 = 0;
    let revenue30 = 0;
    for (const order of recentOrders) {
      for (const item of order.items) {
        booksSold30 += item.quantity;
        revenue30 += item.quantity * item.unit_price;
      }
    }

    const lowStockBooks = state.books
      .filter((book) => book.stock_qty < book.threshold)
      .sort(
        (a, b) =>
          b.threshold - b.stock_qty - (a.threshold - a.stock_qty) ||
          a.title.localeCompare(b.title)
      )
      .slice(0, 10)
      .map((book) => ({
        isbn: book.isbn,
        title: book.title,
        category: book.category,
        publisher_name: getPublisher(book.publisher_id)?.name || 'Unknown Publisher',
        stock_qty: book.stock_qty,
        threshold: book.threshold,
      }));

    const pendingOrders = state.publisherOrders
      .filter((order) => order.status === 'Pending')
      .sort(
        (a, b) =>
          new Date(a.order_date).getTime() - new Date(b.order_date).getTime() ||
          a.order_id - b.order_id
      );

    return {
      total_books: state.books.length,
      total_publishers: state.publishers.length,
      total_customers: state.users.filter((u) => u.role === 'customer').length,
      low_stock_count: state.books.filter((b) => b.stock_qty < b.threshold).length,
      pending_orders_count: pendingOrders.length,
      confirmed_orders_count: state.publisherOrders.filter(
        (o) => o.status === 'Confirmed'
      ).length,
      orders_last_30_days: recentOrders.length,
      books_sold_last_30_days: booksSold30,
      revenue_last_30_days: Number(revenue30.toFixed(2)),
      low_stock_books: lowStockBooks,
      recent_pending_orders: pendingOrders.slice(0, 5).map(enrichPublisherOrder),
    };
  }

  if (pathname === '/reports/sales' && method === 'GET') {
    const startDate = (query.get('startDate') || '').trim();
    const endDate = (query.get('endDate') || '').trim();
    const fields = {};

    if (!isValidDateString(startDate)) {
      fields.startDate = 'Enter a valid start date (YYYY-MM-DD).';
    }
    if (!isValidDateString(endDate)) {
      fields.endDate = 'Enter a valid end date (YYYY-MM-DD).';
    }
    if (!fields.startDate && !fields.endDate && startDate > endDate) {
      fields.endDate = 'End date must be on or after the start date.';
    }
    if (Object.keys(fields).length) {
      throw new ApiError(Object.values(fields)[0], 400, fields);
    }

    const matchingOrders = state.customerOrders.filter((order) => {
      const orderDay = formatLocalDate(new Date(order.order_date));
      return orderDay >= startDate && orderDay <= endDate;
    });

    let totalBooksSold = 0;
    let totalRevenue = 0;
    for (const order of matchingOrders) {
      for (const item of order.items) {
        totalBooksSold += item.quantity;
        totalRevenue += item.quantity * item.unit_price;
      }
    }

    return {
      startDate,
      endDate,
      total_orders: matchingOrders.length,
      total_books_sold: totalBooksSold,
      total_revenue: Number(totalRevenue.toFixed(2)),
    };
  }

  if (pathname === '/reports/top-customers' && method === 'GET') {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const cutoff = threeMonthsAgo.getTime();

    const byUser = new Map();
    for (const order of state.customerOrders) {
      if (new Date(order.order_date).getTime() < cutoff) continue;
      const user = state.users.find(
        (u) => u.user_id === order.user_id && u.role === 'customer'
      );
      if (!user) continue;
      let entry = byUser.get(user.user_id);
      if (!entry) {
        entry = {
          user_id: user.user_id,
          username: user.username,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          order_count: 0,
          total_spent: 0,
        };
        byUser.set(user.user_id, entry);
      }
      entry.order_count += 1;
      entry.total_spent = Number((entry.total_spent + Number(order.total_price)).toFixed(2));
    }

    return [...byUser.values()]
      .sort((a, b) => b.total_spent - a.total_spent || a.user_id - b.user_id)
      .slice(0, 5);
  }

  if (pathname === '/reports/top-books' && method === 'GET') {
    const category = (query.get('category') || '').trim();
    if (!ALLOWED_CATEGORIES.includes(category)) {
      throw new ApiError(
        'Choose a valid category (Science, Art, Religion, History, or Geography).',
        400,
        { category: 'Invalid category.' }
      );
    }

    const byIsbn = new Map();
    for (const order of state.customerOrders) {
      for (const item of order.items) {
        const book = state.books.find(
          (b) => b.isbn === item.isbn && b.category === category
        );
        if (!book) continue;
        let entry = byIsbn.get(book.isbn);
        if (!entry) {
          entry = {
            isbn: book.isbn,
            title: book.title,
            category: book.category,
            total_copies_sold: 0,
            total_revenue: 0,
          };
          byIsbn.set(book.isbn, entry);
        }
        entry.total_copies_sold += item.quantity;
        entry.total_revenue = Number(
          (entry.total_revenue + item.quantity * item.unit_price).toFixed(2)
        );
      }
    }

    const books = [...byIsbn.values()]
      .sort(
        (a, b) =>
          b.total_copies_sold - a.total_copies_sold ||
          b.total_revenue - a.total_revenue ||
          a.isbn.localeCompare(b.isbn)
      )
      .slice(0, 3);

    return { category, books };
  }

  const bookOrdersMatch = /^\/reports\/book-orders\/([^/]+)$/.exec(pathname);
  if (bookOrdersMatch && method === 'GET') {
    const isbn = decodeURIComponent(bookOrdersMatch[1]).trim();
    if (!isbn) {
      throw new ApiError('ISBN is required.', 400);
    }
    const book = state.books.find((b) => b.isbn === isbn);
    if (!book) {
      throw new ApiError('Book not found.', 404);
    }
    const orders = state.publisherOrders.filter((o) => o.isbn === isbn);
    return {
      isbn: book.isbn,
      title: book.title,
      total_orders: orders.length,
      pending_orders: orders.filter((o) => o.status === 'Pending').length,
      confirmed_orders: orders.filter((o) => o.status === 'Confirmed').length,
      total_quantity_ordered: orders.reduce((sum, o) => sum + o.quantity, 0),
    };
  }

  if (pathname === '/reports/pending-orders' && method === 'GET') {
    return state.publisherOrders
      .filter((order) => order.status === 'Pending')
      .sort(
        (a, b) =>
          new Date(a.order_date).getTime() - new Date(b.order_date).getTime() ||
          a.order_id - b.order_id
      )
      .map(enrichPublisherOrder);
  }

  throw new ApiError(`Unsupported demo endpoint: ${method} ${pathname}`, 404);
}
