Rails.application.routes.draw do
  root "home#index"
  get "othello", to: "othello#index"
  post "move", to: "othello#move"
end
