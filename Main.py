from flask import Flask, render_template, request, g
from flask_socketio import SocketIO, emit
import sqlite3
from random import randint, choice
from time import strftime

current_online_users = 1; # should rather be a list of online users. this is fine for now though.

class Game:
    def __init__(self, name, host, game_type):
        self.name = name;
        self.host = host;
        self.players = [];
        self.game_id = str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99));
        self.game = game_type;
        self.chat = [];
        self.currently_ongoing = False;
        
    def convertToDict(self):
        return {"name": self.name, "host": self.host, "players": self.players, "game_id": self.game_id, "game": self.game, "currently_ongoing": self.currently_ongoing};

current_games = [];

def processCookie(cookie):
    output = {};
    cookies = cookie.split(";");
    for cookie in cookies:
        cookie_data = cookie.split("=");
        output[cookie_data[0]] = cookie_data[1];
    return output;

app = Flask(__name__);
socket_io = SocketIO(app);

def getDatabase():
    if "db" not in g:
        g.db = sqlite3.connect("Data.db");
    return g.db;

@app.teardown_appcontext
def closeDatabase(exception):
    db = g.pop("db", None)
    if db is not None:
        db.close()
        
@app.route('/')
def home():
    return render_template('homepage.html');

@app.route('/login')
def login():
    return render_template('login.html');

@app.route('/lobby')
def lobby():
    return render_template('lobby.html');

@app.route('/forums')
def forum():
    return render_template('forums.html');

@app.route('/account')
def account():
    return render_template('account.html');

@app.route('/maps')
def maps():
    return render_template('maps.html');

@app.route('/parts/navbar.html')
def getNavBar():
    return render_template('/parts/navbar.html');

@app.route('/parts/footer.html')
def getFooter():
    return render_template('/parts/footer.html');

@app.route('/upload_profile_picture', methods=['POST'])
def uploadProfilePicture():
    if 'myfile' not in request.files:
        return render_template('account.html');
    
    account = request.cookies.get('account');
    
    
    file = request.files['myfile']
    file.save(f"static/media/profilepictures/{account}.png")
    return render_template('account.html');
    # data = request.json;
    # print(data);

@app.route('/get_account_info', methods=['POST'])
def getAccountInfo():
    account = request.cookies.get('account');
    
    connection = getDatabase()
    cur = connection.cursor()
    
    res = cur.execute(f"SELECT * FROM Accounts WHERE \"Username\"=\"{account}\"");
    res = res.fetchall();
    response = res[0];
    return {
        "creation_date": response[3]
    };
    # data = request.json;
    # print(data);

@app.route('/submit_login', methods=['POST'])
def submitLogin():
    data = request.json;
    username = data["username"];
    password = data["password"];
    
    connection = getDatabase()
    cur = connection.cursor()
    
    res = cur.execute(f"SELECT * FROM Accounts WHERE \"Username\"=\"{username}\" AND \"Password\"=\"{password}\"");
    res = res.fetchall();
    if len(res) > 0:
        return {
            "valid": True,
            "issue": "Log in successful"
        };
    return {
        "valid": False,
        "issue": "Invalid username or password"
    };
    
@app.route('/submit_signup', methods=['POST'])
def signUp():
    data = request.json;
    username = data["username"];
    password = data["password"];
    
    connection = getDatabase()
    cur = connection.cursor()
    
    res = cur.execute(f"SELECT * FROM Accounts WHERE \"Username\"=\"{username}\"");
    res = res.fetchall();
    if len(res) > 0:
        return {
            "valid": False,
            "issue": "Username already taken"
        };
        
    if len(password) < 5:
        return {
            "valid": False,
            "issue": "Password must be longer than 5 characters"
        };
        
    res = cur.execute(f"INSERT INTO Accounts (\"Username\", \"Password\") VALUES (\"{username}\", \"{password}\")");
    connection.commit();
    return {
        "valid": True,
        "issue": "Account succesfully created"
    };

@app.route('/get_site_statistics', methods=['POST'])
def getSiteStatistics():
    
    connection = getDatabase()
    cur = connection.cursor()
    
    return {
        "member_count": len(cur.execute(f"SELECT * FROM Accounts;").fetchall()),
        "map_count": 0,
        "user_count": current_online_users,
        "ongoing_games": 0
    };  #todo


@app.route('/get_game_list', methods=['POST'])
def getGameList():
    output_dict = {"games": []};
    for game in current_games:
        output_dict["games"].append(game.convertToDict());
    return output_dict;

@app.route('/get_game_info', methods=['POST'])
def getGameInfo():
    data = request.json;
    print(f"calling get info with :{data["game"]}");
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            # print(f"returning");
            return_dict = {
                "valid": True,
                "name": current_games[i].name,
                "host": current_games[i].host,
                "players": current_games[i].players,
                "id": current_games[i].game_id,
                "game": current_games[i].game,
            };
            return return_dict;
        i += 1;
    return {
        "valid": False
    };

@app.route('/create_game', methods=['POST'])
def createGame():
    global current_games
    data = request.json;
    if data["game_name"] == "" or data["account"] == "":
        return {
            "valid": False
        };
    for game in current_games:
        if data["game_name"] == game.name:
            return {
                "valid": False
            };
            
    new_game = Game(name=data["game_name"], host=data["account"], game_type=data["game_choice"]);
    current_games.append(new_game);
    return {
        "valid": True,
        "new_game_id": new_game.game_id
    };

@app.route('/get_game_chat', methods=['POST'])
def getGameChat():
    data = request.json;
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            return {
                "valid": True,
                "chat": current_games[i].chat
            };
        i += 1;
    return {
        "valid": False
    };
    
@app.route('/get_object_positions', methods=['POST'])
def getObjectPositions():
    global current_games
    data = request.json;
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            current_game = current_games[i];
        i += 1;
    if current_game == len(current_games):
        return {
            "valid": False
        };
    current_game.positions_x[current_game.players.index(data["account"])] = data["current_x_pos"];
    current_game.positions_y[current_game.players.index(data["account"])] = data["current_y_pos"];
    
    if data["do_projectile_motion"]:
        for projectile in range(len(current_game.projectiles)):
            current_game.positions_x[len(current_game.players) + projectile] += current_game.projectile_directions[projectile][0];
            current_game.positions_y[len(current_game.players) + projectile] += current_game.projectile_directions[projectile][1];
            
    return {
        "valid": True,
        "players": current_game.players,
        "projectiles": current_game.projectiles,
        "positions_x": current_game.positions_x,
        "positions_y": current_game.positions_y
    };

@app.route('/make_projectile', methods=['POST'])
def makeProjectile():
    data = request.json;
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            current_game = current_games[i];
        i += 1;
    
    projectile_tag = str(randint(11, 99)) + str(randint(11, 99)) + str(randint(11, 99));
    projectile_originator = data["account"];
    
    current_game.projectiles.append(projectile_tag);
    print(f"Making projectile: {projectile_tag}");
    current_game.positions_x.append(data["pos_x"]);
    current_game.positions_y.append(data["pos_y"]);
    
    center_point = 402;
    print(data["mouse_x"], data["mouse_y"]);
    vector_magnitude = ((data["mouse_x"] - center_point)**2 + (data["mouse_y"] - center_point)**2)**0.5;
    print(vector_magnitude);
    unit_vector = (-5 * (data["mouse_x"] - center_point)/vector_magnitude, -5 * (data["mouse_y"] - center_point)/vector_magnitude);
    
    print(unit_vector);
        
    current_game.projectile_directions.append(unit_vector);
    
    return {
        "valid": True
    };

@app.route('/get_leaderboard', methods=['POST'])
def refreshLeaderBoard():
    data = request.json;
    game = data["game"];
    
    connection = getDatabase()
    cur = connection.cursor()
    
    return_data = [];
    if game == "mazegame":
        res = cur.execute(f"SELECT * FROM MazeLeaderBoard ORDER BY \"Time\"");
        res = res.fetchall();
        for line in res:
            return_data.append({"account": line[0], "date":  line[1], "time": line[2]});
    return {"data": return_data};
    
@socket_io.on("join_game")
def joinGame(data):
    global games
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            if data["account"] in current_games[i].players:
                return
            current_games[i].players.append(data["account"]);
            break;
        i += 1;
    if i != len(current_games):
        if current_games[i].game == "blockgame":
            current_games[i].colors.append(f"#{choice(hex_values)}{choice(hex_values)}{choice(hex_values)}{choice(hex_values)}{choice(hex_values)}{choice(hex_values)}");
            current_games[i].scores.append(0);
            current_games[i].turn_order.append(data["account"]);
        if current_games[i].game == "realtimegame":
            current_games[i].positions_x.append(randint(0, 1000) * -1);
            current_games[i].positions_y.append(randint(0, 1000) * -1);
        if current_games[i].game == "mazegame":
            current_games[i].completed_levels.append(0);
        emit("update_game", {"game": data["game"], "new_player_list": current_games[i].players}, broadcast=True);

@socket_io.on("send_chat_message")
def sendChatMessage(data):
    global games
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            game = current_games[i];
            break;
        i += 1;
    new_chat_message = {"account": data["account"], "message": data["chat_message"]};
    game.chat.append(new_chat_message);
    emit("update_game_chat", {"game": data["game"]}, broadcast=True);

@socket_io.on("leave_game")
def leaveGame(data):
    global games, current_games
    i = 0;
    # print(f"this data: {data}");
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            if data["account"] in current_games[i].players:
                # print(current_games[i].players);
                
                game = current_games[i];
                game.players.remove(data["account"]);
                
                if len(game.players) == 0:
                    current_games.pop(i);
                break;
        i += 1;
    if i != len(current_games):
        emit("update_game", {"game": data["game"], "new_player_list": current_games[i].players}, broadcast=True);
    
@socket_io.on("start_game")
def startGame(data):
    global games
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            current_games[i].currently_ongoing = True;
            break;
        i += 1;
    emit("start_game", {"game": data["game"]}, broadcast=True);

@socket_io.on("kick_player")
def kickPlayer(data):
    emit("player_kicked", {"player": data["account"]}, broadcast=True);
    
@socket_io.on("parameter_change")
def parameter_change(data):
    global games
    i = 0;
    while i < len(current_games):
        if current_games[i].game_id == data["game"]:
            current_game = current_games[i];
            break;
        i += 1;
    
    for_para = "";

    emit("parameter_update", {"game": data["game"], "parameter": data["parameter"], "new_value": data["new_value"], "for": for_para, "host": current_game.host}, broadcast=True);

if __name__ == '__main__':
    socket_io.run(app, debug=True)