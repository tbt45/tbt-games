Rails.application.routes.draw do
  root "home#index"
  get "othello", to: "othello#index"
  get "marubatsu", to: "marubatsu#index"
  post "move", to: "othello#move"
end
