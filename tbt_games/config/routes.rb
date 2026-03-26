Rails.application.routes.draw do
  root "othello#index"
  post "move", to: "othello#move"
end
