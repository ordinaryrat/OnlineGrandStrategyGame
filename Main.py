from flask import Flask, render_template, request, g
from flask_socketio import SocketIO, emit
import sqlite3
from random import randint, choice
from time import strftime
from ast import literal_eval

current_online_users = 1; # should rather be a list of online users. this is fine for now though.
class Game:
	def __init__(self, name, host, map_type):
		self.name = name;
		self.host = host;
		self.players = [];
		self.tiles = [];
		self.tile_data = {};
		self.game_id = str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99));
		self.map_type = map_type;
		self.chat = [];
		self.currently_ongoing = False;
		self.units_data = {};
		self.units = {};
		self.armies = {};
		self.army_locations = {}; # holds a dictionary of tiles and corresponding units + ids
		self.owners = {};
		self.centers = {};
		self.turn_order = [];
		self.current_turn = 0;
		self.current_round = 1; # Rounds start at 1
			
		self.connections = [];
		
		self.countries = [];
		self.country_data = {};

		self.folder = "";
		self.map_size = [];
		self.tile_positions = [];
		self.tile_centers = [];
		self.background_color = [];
		
		self.diplomacy = {};
		self.battles = {};
		self.current_ongoing_battle = -1;	
	
		self.max_dice_roll = 6; 
		self.custom_dice = False;
			
		self.country_players = {}; # keys are player accounts, values are respective countries
		self.player_countries = {}; 
	   
		self.select_casualty_panel_open = False; # Need to store this on the server in case screen refreshes. False if no country otherwise a string corresponding to the country
		self.select_casualty_panel_amount = 0;

		self.production_rules = [];

		self.countries_current_purchases = {}; # Stored because could carry over as well
		self.countries_current_purchases_placement = {}; 
		
		self.capitals = {}; 
		self.country_capitals = {}; 
	
		self.game_rules = {};

		self.current_actions_taken = [];

		self.previous_tile_owners = []; # This does not need to be shared with the frontend

	def convertToDict(self):
		# Is for getting rudimentary game data on lobby
		return {"name": self.name, "host": self.host, "players": self.players, "game_id": self.game_id, "map_type": self.map_type, "currently_ongoing": self.currently_ongoing};

current_games = {};

def flipDict(input_dict):
	output_dict = {};
	for item in input_dict:
		this_value = input_dict[item];
		if this_value not in output_dict:
			output_dict[this_value] = [];
		output_dict[this_value].append(item);
	return output_dict;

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

def verifyCurrentProduction(game, country, bought_amounts):
	player_current_resources = game.country_data[country]["production"];
	total_resource_cost = 0;
	for this_option in bought_amounts:
		total_resource_cost += game.production_rules[this_option]["cost"] * bought_amounts[this_option]; 
	return player_current_resources - total_resource_cost;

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

@app.route('/room')
def room():
	return render_template('room.html');

@app.route('/ingame')
def ingame():
	return render_template('ingame.html');
	
@app.route('/parts/navbar.html')
def getNavBar():
	return render_template('/parts/navbar.html');

@app.route('/parts/footer.html')
def getFooter():
	return render_template('/parts/footer.html');

@app.route('/get_maps_list', methods=['POST'])
def getMapsList():
	connection = getDatabase();
	cur = connection.cursor();

	res = cur.execute(f"SELECT * FROM Maps");
	res = res.fetchall();
	
	maps = [response[0] for response in res];
	return {
		"maps": maps
	};
	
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
	
	connection = getDatabase();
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
	for game_id in current_games.keys():
		output_dict["games"].append(current_games[game_id].convertToDict());
	return output_dict;

@app.route('/get_game_info', methods=['POST'])
def getGameInfo():
	data = request.json;
	print(f"calling get info with :{data["game"]}");
	if data["game"] in current_games:
		current_game = current_games[data["game"]];
		return_dict = {
			"valid": True,
			"name": current_game.name,
			"host": current_game.host,
			"players": current_game.players,
			"id": current_game.game_id,
			"map": current_game.map_type,
		};
		return return_dict;
	else:
		return {
			"valid": False
		};

@app.route('/get_game_data', methods=['POST'])
def getGameData():
	''' This one will read actual game data in the folder and send it over '''
	data = request.json;
	print(f"calling get info with :{data["game"]}");
	if data["game"] in current_games:
		current_game = current_games[data["game"]];
		# We want 
	else:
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
	if data["game_name"] in list(current_games.values()):
		return {
			"valid": False
		};
			
	new_game = Game(name=data["game_name"], host=data["account"], map_type=data["map_choice"]);
	current_games[new_game.game_id] = new_game;
	return {
		"valid": True,
		"new_game_id": new_game.game_id
	};

@app.route('/load_init_game_data', methods=['POST'])
def loadGameData():
	'''Loads game data when the host clicks to start game. Runs once'''
	print("DOING THIS");
	data = request.json;
	
	game = current_games[data["game"]];
	
	connection = getDatabase();
	cur = connection.cursor();
	
	game_select = cur.execute(f"SELECT * FROM Maps WHERE \"Title\" == \"{game.map_type}\"").fetchall()[0];
	
	folder = game_select[4];
	positions = [];
	
	# In the future this will all be python compiled
	with open(f"static/games/{folder}/map.txt") as positions_file:
		data = literal_eval(positions_file.read());
		tiles = data["tiles"];
		tile_values = data["tile_values"];
		positions = data["positions"];
		map_size = data["map_size"];
		centers = data["centers"];
		connections = data["connections"];
		background_color = data["background_color"];
	
	tile_data = {};
	for tile in range(len(tiles)):
		tile_data[tile] = {"value": tile_values[tile]};
	
	with open(f"static/games/{folder}/init.txt") as init_file:
		data = literal_eval(init_file.read());
		owners = data["owners"];
		units = data["units"];
		turn_order = data["turnorder"];
		diplomacy = data["diplomacy"];
		game_rules = data["rules"];
		
	for country in diplomacy.keys():
		diplomacy[country][country] = "ALLY";
	
	with open(f"static/games/{folder}/countries.txt") as countries_file:
		data = literal_eval(countries_file.read());
		countries = list(data["countries"].keys());
		country_data = data["countries"];
		capitals = data["capitals"];
	units_data = {};
	
	with open(f"static/games/{folder}/units.txt") as units_file:
		data = literal_eval(units_file.read());
		units_data = data["Unit Data"];
	
	with open(f"static/games/{folder}/production.txt") as production_file:
		data = literal_eval(production_file.read());
		production_rules = data["production_rules"];
	
	armies_per_tile = [];
	armies_per_id = {};
	units_per_id = {};
	
	for _ in tiles:
		armies_per_tile.append([]);
	for i, unit in enumerate(units):
		if "hitpoints" in unit:
			hitpoints = unit["hitpoints"];
		else:
			hitpoints = units_data[unit["unit_type"]]["HitPoints"];
		if "Movement" in unit:
			movement_points = unit["Movement"];
		else:
			movement_points = units_data[unit["unit_type"]]["Movement"];
		
		unit_ids = [];
		for _ in range(unit["quantity"]):
			unit_ids.append(str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)));
		
		found_army = False;
		for army in armies_per_tile[unit["location"]]:
			if armies_per_id[army]["owner"] == unit["owner"] and armies_per_id[army]["unit_type"] == unit["unit_type"] and armies_per_id[army]["hitpoints"] == hitpoints:
				armies_per_id[army]["unit_ids"].extend(unit_ids);
				found_army = army;
		if not found_army:
			army_id = str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99));	
			# Army needs to have location, owner, type, hitpoints, unit_ids
			armies_per_id[army_id] = {"location": unit["location"], "owner": unit["owner"], "unit_type": unit["unit_type"], "hitpoints": hitpoints, "unit_ids": unit_ids};
			armies_per_tile[unit["location"]].append(army_id);
			found_army = army_id;
			
		for unit_id in unit_ids:		
			units_per_id[unit_id] = {"location": unit["location"], "owner": unit["owner"], "unit_type": unit["unit_type"], "hitpoints": hitpoints, "movement_points": movement_points, "army": found_army};
	
	for tile in range(len(armies_per_tile)):
		for army in armies_per_tile[tile]:
			# Only need attackers to start battle
			attackers = {};
			defenders = {};
			
			if diplomacy[armies_per_id[army]["owner"]][owners[tile]] == "WAR":
				if armies_per_id[army]["owner"] not in attackers:
					attackers[armies_per_id[army]["owner"]] = [];
				attackers[armies_per_id[army]["owner"]].append(army);
			elif diplomacy[armies_per_id[army]["owner"]][owners[tile]] == "ALLY":
				if armies_per_id[army]["owner"] not in defenders:
					defenders[armies_per_id[army]["owner"]] = [];
				defenders[armies_per_id[army]["owner"]].append(army);
			
			if len(attackers) > 0:
				game.battles[tile] = {
					"attacking_country": list(attackers.keys())[0], # really no other way to even guess (also at least 1 attacker is required)
					"defending_country": owners[tile],
					"attackers": attackers,
					"defenders": defenders,
					"round": 0,
					"casualties_attacker": {},
					"casualties_defender": {},
					"hit_back_casualties_defender": {},
				};
				break;
				
	
	countries_current_purchases = {};
	countries_current_purchases_placement = {};
	
	# TODO Temporary (just setting the players in order)
	

	players_and_countries = {};
	
	for index, country in enumerate(countries):
		if index >= len(game.players):
			break;
		players_and_countries[country] = game.players[index];
		countries_current_purchases[country] = {};
		countries_current_purchases_placement[country] = {};
		
	game.turn_order = turn_order;
	game.country_players = players_and_countries;
	game.player_countries = flipDict(players_and_countries);

	game.folder = folder;
	game.map_size = map_size;
	game.armies = armies_per_id;
	game.army_locations = armies_per_tile;
	game.units = units_per_id;
	game.units_data = units_data;
	game.owners = owners;
	game.tiles = tiles;
	game.tile_data = tile_data;
	game.countries = countries;
	game.connections = connections;
	game.country_data = country_data;
	game.countries_current_purchases = countries_current_purchases;
	game.countries_current_purchases_placement = countries_current_purchases_placement;
	
	game.tile_centers = centers;
	game.tile_positions = positions;
	game.background_color = background_color;
	
	game.diplomacy = diplomacy;
	game.production_rules = production_rules;
	
	game.game_rules = game_rules;
	
	game.capitals = capitals;
	game.country_capitals = dict(zip(list(capitals.values()), list(capitals.keys()))); #just a little helper dictionary to speed up finding country capitals 

	game.previous_tile_owners = game.owners.copy();

	return {};
	
@app.route('/get_init_game_data', methods=['POST'])
def sendInitGameData():
	data = request.json;
	
	game = current_games[data["game"]];
	
	data_dict = {
		"name": game.name,
		"game_id": game.game_id,
		"tiles": game.tiles,
		"tile_data": game.tile_data,
		"folder": game.folder,
		"map_size": game.map_size,
		"positions": game.tile_positions,
		"centers": game.tile_centers,
		"connections": game.connections,
		"owners": game.owners,
		"units_per_id": game.units,
		"units_template_data": game.units_data,
		"armies_per_id": game.armies,
		"armies_per_tile": game.army_locations,
		"background_color": game.background_color,
		"countries": game.countries,
		"country_data": game.country_data,
		"country_players": game.country_players,
		"player_countries": game.player_countries,
		"current_turn": game.turn_order[game.current_turn],
		"diplomacy": game.diplomacy,
		"battles": game.battles,
		"max_dice_roll": game.max_dice_roll,
		"custom_dice": game.custom_dice,
		"current_ongoing_battle": game.current_ongoing_battle,	
		"select_casualty_panel_open": game.select_casualty_panel_open,
		"select_casualty_panel_amount": game.select_casualty_panel_amount,
		"current_round": game.current_round,
		"countries_current_purchases": game.countries_current_purchases, 
		"countries_current_purchases_placement": game.countries_current_purchases_placement, 
		"production_rules": game.production_rules,
		"capitals": game.capitals,
		"game_rules": game.game_rules,
		"current_actions_taken": game.current_actions_taken,
	};
	return data_dict;
	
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

@app.route('/get_battles_for_player', methods=['POST'])
def getBattlesForPlayer():
	data = request.json;
	game = current_games[data["game"]];
	if data["account"] != game.country_players[game.turn_order[game.current_turn]["for"]]:
		return {};
	player_country = data["country"];
	
	found_battles = [];
	for tile in game.battles.keys():
		battle = game.battles[tile];
		if battle["attacking_country"] == player_country or battle["defending_country"] == player_country:
			found_battles.append([tile, battle]);
	return {"battles": found_battles};

@socket_io.on("join_game")
def joinGame(data):
	global games
	if data["game"] not in current_games:
		return;
	if data["account"] in current_games[data["game"]].players:
		return
	else:
		current_games[data["game"]].players.append(data["account"]);
	# Needs to emit this  can check old version in repository
	emit("join_game", {}, broadcast=True);
	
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
	
	game_id = data["game"];
	if game_id not in current_games:
		return;
		
	current_games[game_id].currently_ongoing = True;
	
	emit("start_game", {"game": game_id}, broadcast=True);

@socket_io.on("kick_player")
def kickPlayer(data):
	emit("player_kicked", {"player": data["account"]}, broadcast=True);
	
@socket_io.on("open_battle")
def openBattle(data):
	global games

	game_id = data["game"];
	if game_id not in current_games:
		return;

	game = current_games[game_id];
	game.current_ongoing_battle = data["battle_location"];	

	# Could add required participants and ones that can have a setting to hide these
	commands = [{"command": "OPEN_BATTLE", "location": data["battle_location"], "battle": data["battle_info"]}];
	
	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);
	
@socket_io.on("parameter_change")
def parameterChange(data):
	global games
	i = 0;
	while i < len(current_games):
		if current_games[i].game_id == data["game"]:
			current_game = current_games[i];
			break;
		i += 1;
	
	for_para = "";

	emit("parameter_update", {"game": data["game"], "parameter": data["parameter"], "new_value": data["new_value"], "for": for_para, "host": current_game.host}, broadcast=True);

@socket_io.on("end_turn")
def endTurn(data):
	global games
	game = current_games[data["game"]];
	commands = [];

	# (cybersecurity) Checking if end turn is valid for the current country requires either going through all battles that they take part in and seeing if they are active (new option that can be added)

	print(f"doing this with: {data["account"]} and {game.turn_order[game.current_turn]["for"]}");
	if data["account"] != game.country_players[game.turn_order[game.current_turn]["for"]] and game.turn_order[game.current_turn]["for"] != "":
		#will need more checking than this
		return;
	if game.turn_order[game.current_turn]["type"] == "purchase":
		this_country = game.turn_order[game.current_turn]["for"];
		new_player_resources = verifyCurrentProduction(game, this_country, game.countries_current_purchases[this_country]);
		
		print(f"setting current resources to: {new_player_resources}");
		game.country_data[this_country]["production"] = new_player_resources;
		
		game.countries_current_purchases[this_country] = {};
		commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": this_country, "new_amount": new_player_resources}); 
		commands.append({"command": "RESET_COUNTRY_PURCHASES", "country": this_country}); 

	if game.turn_order[game.current_turn]["type"] == "place":
		this_country = game.turn_order[game.current_turn]["for"];
		game.countries_current_purchases_placement[this_country] = {};

	if game.turn_order[game.current_turn]["type"] == "endturn":	
		# We gotta add to players current production units.
		this_country = game.turn_order[game.current_turn]["for"];	
		
		print(game.country_capitals);
		if (game.owners[game.country_capitals[this_country]] == this_country):
			total_production = game.country_data[this_country]["production"];
			for tile_id, owner in enumerate(game.owners):
				if owner == this_country:	
						total_production += game.tile_data[tile_id]["value"];
				
				game.country_data[this_country]["production"] = total_production;
				commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": this_country, "new_amount": total_production});
	game.current_actions_taken = [];
	game.current_turn += 1;

	# Final one
	if game.turn_order[game.current_turn]["type"] == "endround":
		game.current_round += 1;
		game.current_turn = 0;
	
		for unit_id in game.units.keys():
			if game.units[unit_id]["movement_points"] < game.units_data[game.units[unit_id]["unit_type"]]["Movement"]:
				commands.append({"command": "CHANGE_UNITS_MOVEMENT", "units_to_change": [unit_id], "movement_points": game.units_data[game.units[unit_id]["unit_type"]]["Movement"] - game.units[unit_id]["movement_points"]});
				game.units[unit_id]["movement_points"] = game.units_data[game.units[unit_id]["unit_type"]]["Movement"];

	commands.append({"command": "CHANGE_TURN", "new_turn": game.turn_order[game.current_turn], "new_round": game.current_round});
	
	game.previous_tile_owner = game.owners.copy();

	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

def unitMovement(game, selected_units, to_tile, path_length, reverse_move=False):
	commands = [];

	if (reverse_move):
		commands.append({"command": "CHANGE_UNITS_MOVEMENT", "units_to_change": selected_units, "movement_points": path_length});
	else:
		commands.append({"command": "CHANGE_UNITS_MOVEMENT", "units_to_change": selected_units, "movement_points": -path_length});

	armies_fully_selected = [];
	selected_in_armies = {};
   
	print(game.units);

	original_location = -1;
	if len(selected_units) > 0:
		original_location = game.units[selected_units[0]]["location"];

	for unit_id in selected_units:
		unit_id = str(unit_id);
		in_army = game.units[unit_id]["army"];
		
		if in_army not in selected_in_armies:
			selected_in_armies[in_army] = [];
		selected_in_armies[in_army].append(unit_id);
		
		if len(game.armies[in_army]["unit_ids"]) == len(selected_in_armies[in_army]):
			armies_fully_selected.append(in_army);
		
		if (reverse_move):
			game.units[unit_id]["movement_points"] += path_length;
		else:
			game.units[unit_id]["movement_points"] -= path_length;

	for army_id in selected_in_armies:
		this_army = game.armies[army_id];
		
		for unit_id in selected_in_armies[army_id]:
			game.units[unit_id]["location"] = to_tile;
			
		join_army = -1;
		for other_army_id in game.army_locations[to_tile]:
			other_army = game.armies[other_army_id];
			if other_army["owner"] == this_army["owner"] and other_army["unit_type"] == this_army["unit_type"] and other_army["hitpoints"] == this_army["hitpoints"]:
				join_army = other_army_id;
				break;
		if join_army != -1:
			for unit_id in selected_in_armies[army_id]:
				game.armies[army_id]["unit_ids"].remove(unit_id);
				game.armies[join_army]["unit_ids"].append(unit_id);
				game.units[unit_id]["army"] = join_army;
			if army_id in armies_fully_selected:
				game.army_locations[game.armies[army_id]["location"]].remove(army_id);
				game.armies.pop(army_id);
			commands.append({"command": "UNIT_CHANGE_ARMIES", "original_army": army_id, "new_army": join_army, "units_to_move": selected_in_armies[army_id], "destroy_original": army_id in armies_fully_selected, "add_to_end": True});
			
		else:
			if army_id in armies_fully_selected:
				commands.append({"command": "MOVE_ARMY", "army_id": army_id, "to_tile": to_tile});
				original_location = game.armies[army_id]["location"];
				game.army_locations[original_location].remove(army_id);
				game.army_locations[to_tile].append(army_id);
				
				game.armies[army_id]["location"] = to_tile;
				
			else:
				new_army_id = str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99));
				new_army_dict = {"location": to_tile, "owner": game.armies[army_id]["owner"], "unit_type": game.armies[army_id]["unit_type"], "hitpoints": game.armies[army_id]["hitpoints"]};
				commands.append({"command": "CREATE_ARMY", "army_id": new_army_id, "army_data": new_army_dict});
				new_army_dict["unit_ids"] = [];
							
				for unit_id in selected_in_armies[army_id]:
					new_army_dict["unit_ids"].append(unit_id);
					game.armies[army_id]["unit_ids"].remove(unit_id);
					game.units[unit_id]["army"] = new_army_id;
				game.armies[new_army_id] = new_army_dict;
				
				game.army_locations[to_tile].append(new_army_id);
				
				commands.append({"command": "UNIT_CHANGE_ARMIES", "original_army": army_id, "new_army": new_army_id, "units_to_move": selected_in_armies[army_id], "destroy_original": False, "add_to_end": False});
		
	attackers = {};
	defenders = {};
	for army in game.army_locations[to_tile]:
		if game.diplomacy[game.armies[army]["owner"]][game.owners[to_tile]] == "WAR":
			if game.armies[army]["owner"] not in attackers:
				attackers[game.armies[army]["owner"]] = [];
			attackers[game.armies[army]["owner"]].append(army);
		elif game.diplomacy[game.armies[army]["owner"]][game.owners[to_tile]] == "ALLY":
			if game.armies[army]["owner"] not in defenders:
				defenders[game.armies[army]["owner"]] = [];
			defenders[game.armies[army]["owner"]].append(army);
	if len(list(attackers.keys())) > 0 and len(list(defenders.keys())) == 0:
		new_owner = game.turn_order[game.current_turn]["for"];
		game.owners[to_tile] = new_owner; # Because it was moved to the tile just now. Otherwise we would need to actually look into the battle.
		if not reverse_move:
			commands.append({"command": "CHANGE_TILE_OWNER", "tile": to_tile, "to_owner": new_owner});
		
		if to_tile in game.capitals:
			game.country_data[new_owner]["production"] += game.country_data[game.capitals[to_tile]]["production"]; 
			commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": new_owner, "new_amount": game.country_data[new_owner]["production"]});
			
			game.country_data[game.capitals[to_tile]]["production"] = 0;
			commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": game.capitals[to_tile], "new_amount": 0});

	elif len(list(attackers.keys())) > 0 and len(list(defenders.keys())) > 0:
		if to_tile not in game.battles:
			# This will cause a battle
			game.battles[to_tile] = {
				"attacking_country": game.turn_order[game.current_turn]["for"], # This is who possesses the territory if attackers win
				"defending_country": game.owners[to_tile], # This is who will fight it on the defense when it is there turn. For things like unit selection it depends on actual army owner.
				"attackers": attackers, # Note for both of these, these are armies not individual units
				"defenders": defenders,
				"round": 0,
				"casualties_attacker": {},
				"casualties_defender": {},
				"hit_back_casualties_defender": {}, # Stored in same way as casualties ([owner][unit_type]) these are moved into casualties_defender after 1 round.
			};
		else:
			# We only need to add the new attackers because thats the only way someone can enter the battle.
			for attacker_country in attackers.keys():
				game.battles[to_tile]["attackers"][attacker_country].extend(attackers[attacker_country]);
				game.battles[to_tile]["attackers"][attacker_country] = list(set(game.battles[to_tile]["attackers"][attacker_country]));
		commands.append({"command": "INITIATE_BATTLE", "tile": to_tile, "attacking_country": game.battles[to_tile]["attacking_country"], "defending_country": game.battles[to_tile]["defending_country"]}); # Does cosmetic aspects. A list of all battles will instead be fetched by every battle round.
	
	action_data = {"type": "UNIT_MOVEMENT", "moved_units": selected_units, "from": original_location,"to": to_tile};
	
	if (not reverse_move):
		commands.append({"command": "ADD_TO_CURRENT_ACTIONS_TAKEN", "action": action_data});
		game.current_actions_taken.append(action_data);

	return commands;

@socket_io.on("make_move")
def makeMove(data):
	global games
	game = current_games[data["game"]];
	selected_units = data["selected_units"];
	to_tile = data["to_tile"];
	path_length = data["path_length"]; 
	# Done just so I don't have to do this computation again. Its already done on the front end and we can just use that result. (THIS IS TERRIBLE PRACTICE, FIX when doing the cybersecurity)
	
	commands = unitMovement(game, selected_units, to_tile, path_length); 
	print(f"Sending back commands: {commands}");
	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

def addCasualties(current_casualties, hit_units, game):
	for unit_id in hit_units:
		this_unit_info = game.units[unit_id];
		
		if not this_unit_info["owner"] in current_casualties:
			current_casualties[this_unit_info["owner"]] = {};
		if not this_unit_info["unit_type"] in current_casualties[this_unit_info["owner"]]:
			current_casualties[this_unit_info["owner"]][this_unit_info["unit_type"]] = 0;

		current_casualties[this_unit_info["owner"]][this_unit_info["unit_type"]] += 1;
	return current_casualties;	
def generateUnitHitBackSection(hit_units, game):
	current_section = {};
	for unit_id in hit_units:
		this_unit_info = game.units[unit_id];
		
		if not this_unit_info["owner"] in current_section:
			current_section[this_unit_info["owner"]] = {};
		if not this_unit_info["unit_type"] in current_section[this_unit_info["owner"]]:
			current_section[this_unit_info["owner"]][this_unit_info["unit_type"]] = 0;
		current_section[this_unit_info["owner"]][this_unit_info["unit_type"]] += 1;	
	return current_section;

@socket_io.on("progress_battle")
def progressBattle(data):
	global games
	print("STARTING BATTLE PROGRESS HERE");
	game = current_games[data["game"]];
	battle_location = data["battle_location"];
	
	print(game.battles);
	battle = game.battles[battle_location];
	
	commands = [];
	battle_over = False;
	turn_still_in_progress = False;

	if (len(list(battle["attackers"].keys())) == 0) or ((len(list(battle["defenders"].keys())) == 0) and (len(list(battle["hit_back_casualties_defender"].keys())) == 0)):
		commands.append({"command": "CLEAR_BATTLE", "tile": battle_location});
		if (len(list(battle["attackers"].keys())) == 0):	
			commands.append({"command": "CHANGE_TILE_OWNER", "tile": battle_location, "to_owner": battle["defending_country"]}); # purely for cosmetics
		else:
			game.owners[battle_location] = battle["attacking_country"];
			commands.append({"command": "CHANGE_TILE_OWNER", "tile": battle_location, "to_owner": battle["attacking_country"]});

			if battle_location in game.capitals:
				game.country_data[battle["attacking_country"]]["production"] += game.country_data[battle_location]["production"]; 
				commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": battle["attacking_country"], "new_amount": game.country_data[new_owner]["production"]});
				
				game.country_data[game.capitals[battle_location]]["production"] = 0;
				commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": game.capitals[battle_location], "new_amount": 0});
		game.battles.pop(battle_location);
		
		commands.append({"command": "END_CURRENT_BATTLE"});
		
		battle_over = True;
	else:
		# this would be actual battle
		armies_for_rolls = [];
		if battle["round"] % 2 == 0:
			for attacker_country in battle["attackers"]:
				armies_for_rolls.extend(battle["attackers"][attacker_country]);
		else:
			for defending_country in battle["defenders"]:
				armies_for_rolls.extend(battle["defenders"][defending_country]);
		
		rolls = [];
		rolls_out_of = [];
		hits = 0;
		for army in armies_for_rolls:
			if battle["round"] % 2 == 0:
				rolls_out_of.extend([game.units_data[game.armies[army]["unit_type"]]["Attack"]] * len(game.armies[army]["unit_ids"]));
				for _ in range(len(game.armies[army]["unit_ids"])):
					rolls.append(randint(1, game.max_dice_roll));
					if rolls[-1] <= game.units_data[game.armies[army]["unit_type"]]["Attack"]:
						hits += 1;
			else:
				rolls_out_of.extend([game.units_data[game.armies[army]["unit_type"]]["Defense"]] * len(game.armies[army]["unit_ids"]));
				for _ in range(len(game.armies[army]["unit_ids"])):
					rolls.append(randint(1, game.max_dice_roll));
					if rolls[-1] <= game.units_data[game.armies[army]["unit_type"]]["Defense"]:
						hits += 1;
		if battle["round"] % 2 == 1:
			# Hit backs on just now casualty defender units
			for defender_country in battle["hit_back_casualties_defender"]:
				for defender_unit_type in battle["hit_back_casualties_defender"][defender_country]:
					rolls_out_of.extend([game.units_data[defender_unit_type]["Defense"]] * battle["hit_back_casualties_defender"][defender_country][defender_unit_type]);
					for _ in range(battle["hit_back_casualties_defender"][defender_country][defender_unit_type]):
						rolls.append(randint(1, game.max_dice_roll));
						if rolls[-1] <= game.units_data[defender_unit_type]["Defense"]:
							hits += 1;
		print(rolls_out_of);
		print(rolls);
		commands.append({"command": "BATTLE_DICE_ROLLS", "location": battle_location, "rolls": rolls, "required_rolls": rolls_out_of, "current_turn": game.battles[battle_location]["round"] % 2});
		# Now the player should decide what units to get rid of. If we only have 1 type of unit (or 1 army essentially) fighting this isn't an option.
		if hits > 0:
			if battle["round"] % 2 == 0:
				enemy_units = battle["defenders"];
			else:
				enemy_units = battle["attackers"];
			
			if len(list(enemy_units.keys())) == 1 and len(enemy_units[list(enemy_units.keys())[0]]) == 1:
				# So here its 1 country, 1 army	
				# here we can do it automatically
				army_here = enemy_units[list(enemy_units.keys())[0]][0];
				unit_group = game.armies[army_here]["unit_ids"];
				
				owner_here = game.armies[army_here]["owner"];
				if hits >= len(unit_group):
					# Whole army is gone
					print("DELETING WHOLE ARMY HERE 845");
					hit_units = unit_group;
					if battle["round"] % 2 == 0:
						battle["defenders"][owner_here].remove(army_here);
						if len(battle["defenders"][owner_here]) == 0:
							battle["defenders"].pop(owner_here);
					else:
						battle["attackers"][owner_here].remove(army_here);
						if len(battle["attackers"][owner_here]) == 0:
							battle["attackers"].pop(owner_here);
					game.armies[army_here]["unit_ids"] = [];
					game.army_locations[battle_location].remove(army_here);
					if (battle["round"] % 2 == 0):	
						game.battles[battle_location]["hit_back_casualties_defender"] = generateUnitHitBackSection(hit_units, game);
						game.battles[battle_location]["casualties_defender"] = addCasualties(game.battles[battle_location]["casualties_defender"], hit_units, game);
				
					else:	
						game.battles[battle_location]["casualties_attacker"] = addCasualties(game.battles[battle_location]["casualties_attacker"], hit_units, game);
						battle_over = True;
					
					game.armies.pop(army_here);	
					commands.append({"command": "BATTLE_DELETE_UNITS", "location": battle_location, "units": hit_units, "side": battle["round"] % 2});
				else:
					# Maybe at some point preference with movement idk so units with higher movement aren't selected.
					hit_units = unit_group[0:hits];
					game.armies[army_here]["unit_ids"] = game.armies[army_here]["unit_ids"][hits:];
						
					if (battle["round"] % 2 == 0):	
						game.battles[battle_location]["hit_back_casualties_defender"] = generateUnitHitBackSection(hit_units, game);
						game.battles[battle_location]["casualties_defender"] = addCasualties(game.battles[battle_location]["casualties_defender"], hit_units, game);
					else:	
						game.battles[battle_location]["casualties_attacker"] = addCasualties(game.battles[battle_location]["casualties_attacker"], hit_units, game);
					commands.append({"command": "BATTLE_DELETE_UNITS", "location": battle_location, "units": hit_units, "side": battle["round"] % 2});
			else:
				# More than 1 army on the enemy side
				enemy_unit_ids = [];
				
				for army_owner in enemy_units.keys():
					for this_army in enemy_units[army_owner]:
						enemy_unit_ids.extend(game.armies[this_army]["unit_ids"]);
					
				if (len(enemy_unit_ids) <= hits):	
					hit_units = enemy_unit_ids;
				
					print(enemy_units);
					print(game.army_locations[battle_location]);
					for army_owner in enemy_units.keys():
						for this_army in enemy_units[army_owner]:
							game.armies[this_army]["unit_ids"] = [];
							game.army_locations[battle_location].remove(this_army);
										
					commands.append({"command": "BATTLE_DELETE_UNITS", "location": battle_location, "units": hit_units, "side": battle["round"] % 2});
					side = battle["round"] % 2;
					if (side == 0):	
						game.battles[battle_location]["hit_back_casualties_defender"] = generateUnitHitBackSection(hit_units, game);
						game.battles[battle_location]["casualties_defender"] = addCasualties(game.battles[battle_location]["casualties_defender"], hit_units, game);
					else:	
						game.battles[battle_location]["casualties_attacker"] = addCasualties(game.battles[battle_location]["casualties_attacker"], hit_units, game);
						battle_over = True;
					for army_owner in enemy_units.keys():
						for this_army in enemy_units[army_owner]:
							game.armies.pop(this_army);
				else:
					# here we would need to have player select what to get rid of
					this_country_here =  game.battles[battle_location]["defending_country" if battle["round"] % 2 == 0 else "attacking_country"];
					commands.append({"command": "BATTLE_SELECT_CASUALTIES", "location": battle_location, "country": this_country_here, "amount": hits, "side": battle["round"] % 2}); # We can have it preselect the weakest units on the front end
					turn_still_in_progress = True;
					game.select_casualty_panel_open = this_country_here;
					game.select_casualty_panel_amount = hits;
		end_on_defender_loss = False;
		if not battle_over and battle["round"] % 2 == 1:
			game.battles[battle_location]["hit_back_casualties_defender"] = {};
			print(game.battles[battle_location]);
			print(len(list(game.battles[battle_location]["defenders"].keys())));	
			if len(list(game.battles[battle_location]["defenders"].keys())) == 0:
				battle_over = True;
				end_on_defender_loss = True; 
				print("SAYING DEFENDER LOST");
			print("HERE");
		if not battle_over and not turn_still_in_progress:
			game.battles[battle_location]["round"] += 1;	
			commands.append({"command": "INCREMENT_BATTLE_TURN", "location": battle_location, "battle_over": False, "battle_info": game.battles[battle_location]});
		elif battle_over and not turn_still_in_progress:
			if battle["round"] % 2 == 0 or end_on_defender_loss:
				game.owners[battle_location] = battle["attacking_country"];
				commands.append({"command": "CHANGE_TILE_OWNER", "tile": battle_location, "to_owner": battle["attacking_country"]});
					
				if battle_location in game.capitals:
					game.country_data[battle["attacking_country"]]["production"] += game.country_data[battle_location]["production"]; 
					commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": battle["attacking_country"], "new_amount": game.country_data[new_owner]["production"]});
					
					game.country_data[game.capitals[battle_location]]["production"] = 0;
					commands.append({"command": "CHANGE_COUNTRY_RESOURCES", "country": game.capitals[battle_location], "new_amount": 0});
			else:
				commands.append({"command": "CHANGE_TILE_OWNER", "tile": battle_location, "to_owner": battle["defending_country"]});
			game.battles.pop(battle_location);
			
			commands.append({"command": "END_CURRENT_BATTLE"});
			
			game.current_ongoing_battle = -1;
			commands.append({"command": "INCREMENT_BATTLE_TURN", "location": battle_location, "battle_over": True, "battle_info": {}});
	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);
		
@socket_io.on("battle_select_casualties")
def battleSelectCasualties(data):
	global games
	game = current_games[data["game"]];
	battle_location = data["battle_location"];
	armies = data["armies"];
	amounts = data["amounts"];
	side = data["side"];	
	
	battle = game.battles[battle_location];
	
	commands = [];
	units_hit = [];	
	i = 0;
	while i < len(armies):
		army_id = armies[i];
		unit_group = game.armies[army_id]["unit_ids"];	
		units_hit.extend(unit_group[0:amounts[i]]);
		game.armies[army_id]["unit_ids"] = unit_group[amounts[i]:];
		owner_here = game.armies[army_id]["owner"];
		print(game.battles[battle_location]);
		if len(game.armies[army_id]["unit_ids"]) == 0:	
			game.battles[battle_location]["attackers" if side == 1 else "defenders"][owner_here].remove(army_id);
			game.army_locations[battle_location].remove(army_id); 
			game.armies.pop(army_id);	
		i += 1;
	commands.append({"command": "BATTLE_DELETE_UNITS", "location": battle_location, "units": units_hit, "side": battle["round"] % 2});
	
	game.select_casualty_panel_open = False;
	game.select_casualty_panel_amount = 0;
	
	if (side == 0):	
		game.battles[battle_location]["hit_back_casualties_defender"] = generateUnitHitBackSection(units_hit, game);
		game.battles[battle_location]["casualties_defender"] = addCasualties(game.battles[battle_location]["casualties_defender"], units_hit, game);
	else:	
		game.battles[battle_location]["casualties_attacker"] = addCasualties(game.battles[battle_location]["casualties_attacker"], units_hit, game);

	battle_over = False;
	if len(list(game.battles[battle_location]["defenders"].keys())) == 0:
		battle_over = True;
		game.current_ongoing_battle = -1;
		game.owners[battle_location] = battle["attacking_country"];
		commands.append({"command": "CHANGE_TILE_OWNER", "tile": battle_location, "to_owner": battle["attacking_country"]});
	game.battles[battle_location]["round"] += 1;
	commands.append({"command": "INCREMENT_BATTLE_TURN", "location": battle_location, "battle_over": battle_over, "battle_info": game.battles[battle_location]}); # battle cannot be over with this

	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

@socket_io.on("buy_units")
def buyUnits(data):
	global games
	
	# This is the thing when confirm is pressed on the production menu
	game = current_games[data["game"]];
	country = data["country"];
	if game.turn_order[game.current_turn]["for"] != country:
		return;
	
	if game.turn_order[game.current_turn]["type"] != "purchase":
		return;
	
	bought_amounts = data["bought_unit_amounts"];

	game.countries_current_purchases[country] = {};

	commands = [];

	print(f"bought amounts: {bought_amounts}");
	game_current_purchase_options = game.production_rules;
	
	leftover_money = verifyCurrentProduction(game, country, bought_amounts);

	if leftover_money >= 0:	
		game.countries_current_purchases_placement[country] = {};
		for bought_option in bought_amounts:
			for unit_production in game.production_rules[bought_option]["provides"]:
				if unit_production[0] not in game.countries_current_purchases_placement[country]:
					game.countries_current_purchases_placement[country][unit_production[0]] = 0;
				game.countries_current_purchases_placement[country][unit_production[0]] += unit_production[1] * bought_amounts[bought_option];
		
		game.countries_current_purchases[country] = bought_amounts;
		
		commands.append({"command": "PLAYER_BOUGHT_UNITS", "country": country, "bought_productions": game.countries_current_purchases[country], "bought_units": game.countries_current_purchases_placement[country]});	

	print(f"now commands: {commands}");
	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

@socket_io.on("place_units")
def placeUnits(data):
	global games
	# needs some more work to verify this is possible
	game = current_games[data["game"]];
	country = data["country"];

	units_to_place = data["placed_units"];	
	place_location = data["place_location"];

	commands = [];
	new_unit_ids = [];

	for unit_type in units_to_place:
		if units_to_place[unit_type] <= 0:
			continue;

		army_to_add_to = -1;
		army_is_new = False;
		hitpoints = game.units_data[unit_type]["HitPoints"];

		for army in game.army_locations[place_location]:
			# gonna need to check for hitpoints as well when that is done
			if game.armies[army]["owner"] == country and game.armies[army]["unit_type"] == unit_type:
				army_to_add_to = army;
				break;

		unit_ids = [];
		for _ in range(units_to_place[unit_type]):
			unit_ids.append(str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)));		
			new_unit_ids.append(unit_ids[-1]);

		if army_to_add_to == -1:
			army_to_add_to = str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99)) + str(randint(10, 99));
			new_army_dict = {"owner": country, "location": place_location, "unit_type": unit_type, "unit_ids": unit_ids, "hitpoints": hitpoints};
			commands.append({"command": "CREATE_ARMY", "army_id": army_to_add_to, "army_data": new_army_dict});
			army_is_new = True;
			game.armies[army_to_add_to] = new_army_dict;
			game.army_locations[place_location].append(army_to_add_to);
		else:
			game.armies[army_to_add_to]["unit_ids"].extend(unit_ids); 
		for unit_id in unit_ids:
			new_unit_dict = {"unit_type": unit_type, "owner": country, "army": army_to_add_to, "hitpoints": hitpoints, "location": place_location, "movement_points": game.units_data[unit_type]["Movement"]};
			game.units[unit_id] = new_unit_dict;
			commands.append({"command": "CREATE_UNIT", "new_unit_id": unit_id, "new_unit_dict": new_unit_dict});

		if not army_is_new:
			# This is for modifying the interface
			commands.append({"command": "ADD_UNITS_TO_ARMY", "to_army_id": army_to_add_to, "unit_ids": unit_ids});

		# Decrement from production
		game.countries_current_purchases_placement[country][unit_type] -= units_to_place[unit_type];
		commands.append({"command": "PLAYER_REMOVE_FROM_PLACE", "country": country, "unit_type": unit_type, "amount": units_to_place[unit_type]});
		
	action_data = {"type": "UNIT_PLACE", "placed_units": units_to_place, "where": place_location, "unit_ids": new_unit_ids};
	commands.append({"command": "ADD_TO_CURRENT_ACTIONS_TAKEN", "action": action_data});
	game.current_actions_taken.append(action_data);

	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

@socket_io.on("undo_action")
def undoAction(data):
	global games
	# needs some more work to verify this is possible
	game = current_games[data["game"]];
	action_num = data["action_num"];

	for_country = game.turn_order[game.current_turn]["for"];

	commands = [];
	valid = True;

	# Check for validity
	if valid:
		action_to_undo = game.current_actions_taken[action_num];
		
		if (action_to_undo["type"] == "UNIT_PLACE"):
			commands.append({"command": "DELETE_UNITS", "units": action_to_undo["unit_ids"]});

			units_to_remove = action_to_undo["unit_ids"];

			for unit_id in units_to_remove:
				from_army = game.units[unit_id]["army"];

				game.armies[from_army]["unit_ids"].remove(unit_id);

				if (len(game.armies[from_army]["unit_ids"]) == 0):
					game.army_locations[game.armies[from_army]["location"]].remove(from_army);
					game.armies.pop(from_army);
				game.countries_current_purchases_placement[for_country][game.units[unit_id]["unit_type"]] += 1;
				
				game.units.pop(unit_id);

			commands.append({"command": "PLAYER_BOUGHT_UNITS", "country": for_country, "bought_productions": [], "bought_units": game.countries_current_purchases_placement[for_country]});

		elif (action_to_undo["type"] == "UNIT_MOVEMENT"):
			commands = unitMovement(game, action_to_undo["moved_units"], action_to_undo["from"], 1, reverse_move=True); #TODO at somepoint will need to add a-star search to python so it's not just 1.
			from_tile = action_to_undo["to"];
			if (game.previous_tile_owners[from_tile] != game.owners[from_tile]):
				found_another_army = False;
				for army in game.army_locations[from_tile]:
					if game.armies[army]["owner"] == game.owners[from_tile]:
						found_another_army = True;
				if not found_another_army:
					game.owners[from_tile] = game.previous_tile_owners[from_tile];
					commands.append({"command": "CHANGE_TILE_OWNER", "tile": from_tile, "to_owner": game.previous_tile_owners[from_tile]});
			
			if from_tile in game.battles:
				for attacking_country in list(game.battles[from_tile]["attackers"].keys()).copy():
					for attacker in game.battles[from_tile]["attackers"][attacking_country].copy():
						if attacker not in game.army_locations[from_tile]:
							game.battles[from_tile]["attackers"][attacking_country].remove(attacker);
							if not len(game.battles[from_tile]["attackers"][attacking_country]):
								game.battles[from_tile]["attackers"].pop(attacking_country);
				if not len(list(game.battles[from_tile]["attackers"].keys())):
					commands.append({"command": "CHANGE_TILE_OWNER", "tile": from_tile, "to_owner": game.owners[from_tile]});
					del game.battles[from_tile];

					# In the case of defenders abandoning, it still appears as a battle that needs to be resolved on the attackers turn.

		commands.append({"command": "REMOVE_FROM_CURRENT_ACTIONS_TAKEN", "action_num": action_num});
		game.current_actions_taken.pop(action_num);
	emit("game_update", {"game": data["game"], "commands": commands}, broadcast=True);

if __name__ == '__main__':
	socket_io.run(app, debug=True)
