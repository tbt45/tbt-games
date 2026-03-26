Rails.application.routes.draw do
  root "home#index"
  get "othello", to: "othello#index"
  get "marubatsu", to: "marubatsu#index"
  get "tetris", to: "tetris#index"
  post "move", to: "othello#move"
end
