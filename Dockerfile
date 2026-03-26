FROM ruby:2.7.6

RUN apt-get update -qq && apt-get install -y \
  build-essential \
  nodejs \
  npm \
  sqlite3 \
  libsqlite3-dev \
  && npm install -g yarn \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY Gemfile Gemfile.lock* ./
RUN bundle install

COPY package.json yarn.lock* ./
RUN yarn install --check-files || true

COPY . .

RUN chmod +x /app/bin/docker-entrypoint

EXPOSE 3000

ENTRYPOINT ["/app/bin/docker-entrypoint"]
CMD ["bundle", "exec", "rails", "server", "-b", "0.0.0.0"]
