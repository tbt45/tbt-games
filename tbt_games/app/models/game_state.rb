class GameState < ApplicationRecord
  serialize :board, Array

  validates :board, presence: true
  validates :turn, inclusion: { in: [1, 2] }
end
