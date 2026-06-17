function changeTurn(new_turn, new_round) {
	if (current_turn["type"] === "purchase") {
		unit_production_selected_amounts = {};	
		new_units_purchased_section.innerHTML = "";
		rightbar_production_divs = {};	
	}
	current_turn = new_turn;
	current_round = new_round;
	current_round_text.innerText = `Round: ${current_round}`;	
	is_current_turn = (account == country_players[current_turn["for"]]);
	
	interface_div_current_actions_taken.innerHTML = "";
	current_actions_taken = [];
	current_actions_taken_divs = [];

	refreshTurnSection();
}
async function endTurn() {
	units_selected_div_open = false;
	units_selected_section.style.display = "none";
	
	unit_place_panel_open = false;
	unit_place_panel.style.display = "none";

	unit_production_panel_open = false;
	unit_production_panel.style.display = "none";
	
	current_battle_open = -1;
	battle_holder_div.style.display = "none";

	battle_being_fought_text.remove();

	socket.emit("end_turn", 
		({
			game: game_id,
			account: account
		})
	);
}
async function getBattlesList() {
	const response = await fetch("/get_battles_for_player", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			"game": game_id,
			"account": account,
			"country": current_turn["for"]
		})
	});
	
	var data = await response.json();
	
	return data;
}

async function refreshTurnSection() {
	country_playing_text.innerText = current_turn["name"];
	if (current_turn["type"] == "combat" || current_turn["type"] == "non-combat" || current_turn["type"] == "place") {
		interface_div_current_actions_taken.style.removeProperty("display");
		if (current_turn["type"] === "place") {	
			interface_div_current_actions_taken.style.top = "150px";
		} else {
			interface_div_current_actions_taken.style.top = "60px";
		}
	} else {
		interface_div_current_actions_taken.style.display = "none";
	}
	if (is_current_turn) {
		end_turn_button.style.display = "flex";
		if (current_turn["type"] == "combat" || current_turn["type"] == "non-combat" || current_turn["type"] == "purchase" || current_turn["type"] == "place") {
			turn_info_div.innerHTML = "";
			if (current_turn["type"] === "place") {
				const this_country_here = current_turn["for"];
				console.log(current_actions_taken);
				if (current_actions_taken.length === 0 && Math.sumPrecise(Object.values(countries_current_purchases_placement[this_country_here])) === 0) {
					endTurn();
				} else {
					new_units_purchased_section = document.createElement("div");
					new_units_purchased_section.style.display = "flex";
					turn_info_div.appendChild(new_units_purchased_section);
					
					addProductionUnits(this_country_here, countries_current_purchases_placement[this_country_here]);
				}
			} else if (current_turn["type"] === "purchase") {
				const open_production_panel_button = document.createElement("button");
				open_production_panel_button.innerText = "Open Production Panel";
				open_production_panel_button.onclick = function() {
					if (!unit_production_panel_open) {
						openProductionPanel();
					}
				};
				turn_info_div.appendChild(open_production_panel_button);
				

				const this_country_here = current_turn["for"];

				new_units_purchased_section = document.createElement("div");
				new_units_purchased_section.style.display = "flex";
			
				turn_info_div.appendChild(new_units_purchased_section);

				if (Object.keys(countries_current_purchases_placement[this_country_here]).length === 0) {
					openProductionPanel(); // open automatically	
				} else {
					addProductionUnits(this_country_here, countries_current_purchases_placement[this_country_here]);
				}
			}
		} else if (current_turn["type"] == "battle") {
			end_turn_button.style.display = "none";
	
			const battles_list_data = await getBattlesList();
			var battles_list = battles_list_data.battles;
			console.log(battles_list);
			if (!battles_list.length) {
				endTurn();
			}
			for (var battle_i = 0; battle_i < battles_list.length; battle_i++) {
				const i = battle_i;
				const battle_button_doc = document.createElement("button");
				const location_here = battles_list[i][0];
				const battle_here = battles_list[i][1];
				if (current_battle_open === location_here) {
					continue;
				}

				battle_button_doc.innerText = `Battle in ${tile_names[location_here]}`;
				
				battle_button_doc.onclick = function() {
					if (current_battle_open === -1) {
						if (!(Object.keys(battle_here["attackers"]).length == 0 || Object.keys(battle_here["defenders"]).length == 0)) {
							socket.emit("open_battle", // tells server this battle has begun. We can have all players view this (or all players who have a setting enabled to view external battles)
								({
									game: game_id,
									account: account,
									battle_location: location_here,
									battle_info: battle_here
								})
							);
						}
						openBattle(location_here, battle_here);
					}
				};
				
				battle_buttons[location_here] = battle_button_doc;
				battles_section.appendChild(battle_button_doc);
			} 
		} else {
			end_turn_button.style.display = "none";
			endTurn();
		}
	} else {
		if (current_turn["type"] === "purchase") {
			new_units_purchased_section = document.createElement("div");
			new_units_purchased_section.style.display = "flex";
			turn_info_div.appendChild(new_units_purchased_section);
			
			addProductionUnits(current_turn["for"], countries_current_purchases_placement[current_turn["for"]]);
		}
		if (current_turn["type"] === "place") {
			new_units_purchased_section = document.createElement("div");
			new_units_purchased_section.style.display = "flex";
			turn_info_div.appendChild(new_units_purchased_section);
			
			addProductionUnits(current_turn["for"], countries_current_purchases_placement[current_turn["for"]]);
		}
		if (end_turn_button) {
			end_turn_button.style.display = "none";
		}
	}
	flag_image.src = country_flag_images[current_turn["for"]].src;
	player_current_production.innerText = `${country_data[current_turn["for"]]["production"]} (+${calculatePlayerProductionGain(current_turn["for"])})`;
}
