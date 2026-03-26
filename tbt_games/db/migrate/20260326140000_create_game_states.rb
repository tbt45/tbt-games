class CreateGameStates < ActiveRecord::Migration[6.1]
  def change
    create_table :game_states do |t|
      t.text :board, null: false
      t.integer :turn, null: false, default: 1

      t.timestamps
    end
  end
end
