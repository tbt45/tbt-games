class OthelloController < ApplicationController
  protect_from_forgery with: :null_session, only: [:move]

  BOARD_SIZE = 8
  INITIAL_BOARD = begin
    board = Array.new(BOARD_SIZE) { Array.new(BOARD_SIZE, 0) }
    board[3][3] = 2
    board[3][4] = 1
    board[4][3] = 1
    board[4][4] = 2
    board
  end

  def index
    @state = GameState.first_or_create!(board: INITIAL_BOARD, turn: 1)
  end

  def move
    state = GameState.first_or_create!(board: INITIAL_BOARD, turn: 1)
    board = normalized_board(move_params[:board])
    turn = move_params[:turn].to_i

    if board
      state.update!(board: board, turn: turn)
    end

    render json: { ok: true, board: state.board, turn: state.turn }
  end

  private

  def move_params
    params.require(:state).permit(:turn, board: [])
  end

  def normalized_board(raw_board)
    return nil unless raw_board.is_a?(Array) && raw_board.length == BOARD_SIZE

    raw_board.map do |row|
      return nil unless row.is_a?(Array) && row.length == BOARD_SIZE

      row.map { |cell| cell.to_i.clamp(0, 2) }
    end
  end
end
