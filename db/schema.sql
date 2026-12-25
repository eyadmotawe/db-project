CREATE TABLE users (
    user_id          BIGINT       AUTO_INCREMENT PRIMARY KEY,
    email            VARCHAR(255) NOT NULL UNIQUE,
    username         VARCHAR(63)  NOT NULL UNIQUE,
    password_hash    TEXT         NOT NULL,
    role             VARCHAR(20)  NOT NULL DEFAULT 'customer'
                                  CHECK (role IN ('customer', 'admin')),
    first_name       VARCHAR(63)  NOT NULL,
    last_name        VARCHAR(63)  NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    phone            VARCHAR(63)  NOT NULL
);

CREATE TABLE publishers (
    publisher_id      BIGINT       AUTO_INCREMENT PRIMARY KEY,
    name              VARCHAR(255) NOT NULL UNIQUE,
    publisher_address VARCHAR(255) NOT NULL,
    phone             VARCHAR(63)  NOT NULL
);

CREATE TABLE books (
    isbn             VARCHAR(20)    PRIMARY KEY,
    title            VARCHAR(255)   NOT NULL,
    category         VARCHAR(255)   NOT NULL
                                    CHECK (category IN ('Science', 'Art', 'Religion', 'History', 'Geography')),
    publication_year SMALLINT       NOT NULL
                                    CHECK (publication_year > 0),
    publisher_id     BIGINT         NOT NULL,
    CONSTRAINT fk_books_publisher
        FOREIGN KEY (publisher_id)
        REFERENCES publishers(publisher_id)
        ON DELETE RESTRICT,
    price            DECIMAL(10, 2) NOT NULL CHECK (price > 0),
    stock_qty        INT            NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    threshold        INT            NOT NULL CHECK (threshold >= 0),
    cover_image_url  VARCHAR(500)   NULL DEFAULT NULL
);

CREATE TABLE authors (
    author_id BIGINT       AUTO_INCREMENT PRIMARY KEY,
    name      VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE book_authors (
    author_id BIGINT      NOT NULL,
    isbn      VARCHAR(20) NOT NULL,
    PRIMARY KEY (isbn, author_id),
    CONSTRAINT fk_book_authors_author_id
        FOREIGN KEY (author_id)
        REFERENCES authors(author_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_book_authors_isbn
        FOREIGN KEY (isbn)
        REFERENCES books(isbn)
        ON DELETE RESTRICT
);

CREATE TABLE carts (
    cart_id    BIGINT    AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT    NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_carts_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);

CREATE TABLE cart_items (
    cart_id  BIGINT      NOT NULL,
    isbn     VARCHAR(20) NOT NULL,
    quantity INT         NOT NULL CHECK (quantity > 0),
    added_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cart_id, isbn),
    CONSTRAINT fk_cart_items_cart
        FOREIGN KEY (cart_id)
        REFERENCES carts(cart_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_book
        FOREIGN KEY (isbn)
        REFERENCES books(isbn)
        ON DELETE RESTRICT
);

CREATE TABLE customer_orders (
    order_id    BIGINT         AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT         NOT NULL,
    order_date  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_price DECIMAL(10, 2) NOT NULL CHECK (total_price > 0),
    CONSTRAINT fk_customer_orders_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
);

CREATE TABLE customer_order_items (
    order_id   BIGINT         NOT NULL,
    isbn       VARCHAR(20)    NOT NULL,
    quantity   INT            NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price > 0),
    PRIMARY KEY (order_id, isbn),
    CONSTRAINT fk_customer_order_items_order
        FOREIGN KEY (order_id)
        REFERENCES customer_orders(order_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_customer_order_items_book
        FOREIGN KEY (isbn)
        REFERENCES books(isbn)
        ON DELETE RESTRICT
);

CREATE TABLE publisher_orders (
    order_id   BIGINT      AUTO_INCREMENT PRIMARY KEY,
    isbn       VARCHAR(20) NOT NULL,
    quantity   INT         NOT NULL CHECK (quantity > 0),
    order_date DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status     VARCHAR(20) NOT NULL DEFAULT 'Pending'
                           CHECK (status IN ('Pending', 'Confirmed')),
    CONSTRAINT fk_publisher_orders_book
        FOREIGN KEY (isbn)
        REFERENCES books(isbn)
        ON DELETE RESTRICT
);

CREATE INDEX idx_books_category
    ON books(category);

CREATE INDEX idx_books_title
    ON books(title);

CREATE INDEX idx_customer_orders_date_user_total
    ON customer_orders(order_date, user_id, total_price);

CREATE INDEX idx_customer_orders_user_date
    ON customer_orders(user_id, order_date);

CREATE INDEX idx_publisher_orders_status_date
    ON publisher_orders(status, order_date);

