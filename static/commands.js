// Functions placeDiceRolls(), battleDeleteUnits() are in battles.js

function moveArmy(army_id, to_tile) {
	tile_unit_container_divs[to_tile].appendChild(army_divs[army_id]);
	
	if (game_rules["worldwrap"]) {
		tile_unit_l_container_divs[to_tile].appendChild(army_divs_l[army_id]);
		tile_unit_r_container_divs[to_tile].appendChild(army_divs_r[army_id]);
	}

	const army_units = armies_per_id[army_id]["unit_ids"];
	for (var unit_in_army_num = 0; unit_in_army_num < army_units.length; unit_in_army_num++) {
		units_per_id[army_units[unit_in_army_num]]["location"] = to_tile;
	}
	
	const original_army_location = armies_per_tile[armies_per_id[army_id]["location"]];
	original_army_location.splice(original_army_location.indexOf(army_id), 1);
	armies_per_tile[to_tile].push(army_id);
}
function createArmy(new_army_id, new_army_data, push_on_tile=true) {
	const new_army_location = new_army_data["location"];
	const army_owner = new_army_data["owner"];
	const army_unit_type = new_army_data["unit_type"];
	
	if (push_on_tile) {
		armies_per_tile[new_army_location].push(new_army_id);
	}
	
	var preset_unit_ids = [];

	if (new_army_data["unit_ids"] !== undefined && new_army_data["unit_ids"].length > 0) {
		preset_unit_ids = new_army_data["unit_ids"];
	}

	armies_per_id[new_army_id] = {"location": new_army_location, "owner": army_owner, "unit_type": army_unit_type, "hitpoints": new_army_data["hitpoints"], "unit_ids": preset_unit_ids}; 
	
	const army_div = document.createElement("div");
	const army_image = document.createElement("img");
	const army_unit_count = document.createElement("h5");
	
	const army_unit_count_c = document.createElement("h5");	
	const army_unit_count_r = document.createElement("h5");	
	
	army_image.src = `static/games/${game_folder}/units/${army_owner}/${army_unit_type}.png`;
	army_image.classList.add("ignorepointerevents");
	
	const valid_image_preexists = (army_unit_type in unit_images);
	if (!(army_owner in unit_images)) {
		unit_images[army_owner] = {};
	}
	if (!(army_unit_type in unit_images[army_owner])) {
		// Might as well get the hovered ones from here as well	
		let new_promise = new Promise((resolve, reject) => {
			const unit_data_image = new Image();
			const unit_promise_index = unit_data_images_temp.length + 1;	
			unit_data_image.onload = function() {
				[unit_image_data, hovered_source] = getDataTileColor(unit_data_image, -1, modifier=30);
				unit_images[army_owner][army_unit_type] = unit_image_data;
			
				if (hovered_unit_images[army_owner] === undefined) {
					hovered_unit_images[army_owner] = {};
				}
				hovered_unit_images[army_owner][army_unit_type] = hovered_source;
			
				army_unit_count.classList.add("ignorepointerevents");
				army_unit_count.style.position = "absolute";
				army_unit_count.style.left = `${unit_image_data.width/2}px`;
				army_unit_count.style.top = `${(unit_image_data.height/2) - 10}px`;
		
				if (game_rules["worldwrap"]) {
					army_unit_count_c.style.position = "absolute";
					army_unit_count_c.style.left = `${unit_image_data.width/2}px`;
					army_unit_count_c.style.top = `${(unit_image_data.height/2) - 10}px`;
				
					army_unit_count_r.style.position = "absolute";
					army_unit_count_r.style.left = `${unit_image_data.width/2}px`;
					army_unit_count_r.style.top = `${(unit_image_data.height/2) - 10}px`;

					army_unit_count_c.style.color = "#FFFFFF";
					army_unit_count_c.style.fontWeight = "bold";
					army_unit_count_c.innerText = new_army_data.unit_ids.length;

					army_unit_count_r.style.color = "#FFFFFF";
					army_unit_count_r.style.fontWeight = "bold";
					army_unit_count_r.innerText = new_army_data.unit_ids.length;
				
					army_div_c.appendChild(army_unit_count_c);
					army_div_r.appendChild(army_unit_count_r);
				}

				resolve(unit_images[army_owner][army_unit_type].width);	
				// We are doing this purely to make sure that the file is actually loaded. This actually became an issue specifically with trying to make refreshes show the currently open battle	
			}
		
			unit_data_image.src = `static/games/${game_folder}/units/${army_owner}/${army_unit_type}.png`;
		});
		unit_data_images_temp.push(new_promise);
	} else {		
		army_unit_count.classList.add("ignorepointerevents");
		army_unit_count.style.position = "absolute";
		army_unit_count.style.left = `${unit_images[army_owner][army_unit_type].width/2}px`;
		army_unit_count.style.top = `${(unit_images[army_owner][army_unit_type].height/2) - 10}px`;
	}
	
	army_unit_count.style.color = "#FFFFFF";
	army_unit_count.style.fontWeight = "bold";
	army_unit_count.innerText = new_army_data.unit_ids.length;

	if (new_army_data.unit_ids.length === 1) {
		army_unit_count.style.display = "none";

		if (game_rules["worldwrap"]) {
			army_unit_count_c.style.display = "none";
			army_unit_count_r.style.display = "none";
		}
	}

	army_div.style.position = "relative";
	army_div.style.zIndex = "3";
	army_div.id = new_army_id;
	
	army_images[new_army_id] = army_image;
	
	army_div.appendChild(army_image);

	const army_div_c = army_div.cloneNode(true);
	const army_div_r = army_div.cloneNode(true);

	if (game_rules["worldwrap"]) {
		army_divs_l[new_army_id] = army_div;
		army_divs[new_army_id] = army_div_c;
		army_divs_r[new_army_id] = army_div_r;
	} else {
		army_divs[new_army_id] = army_div;
	}
	
	if (game_rules["worldwrap"]) {
		tile_unit_l_container_divs[new_army_location].appendChild(army_div);
		
		army_div_c.style.position = "relative";
		army_div_c.style.zIndex = "3";
		army_div_c.id = `${new_army_id}c`;

		army_div_r.style.position = "relative";
		army_div_r.style.zIndex = "3";
		army_div_r.id = `${new_army_id}r`;
	
		tile_unit_container_divs[new_army_location].appendChild(army_div_c);
		tile_unit_r_container_divs[new_army_location].appendChild(army_div_r);

		var unit_image_data = unit_images[army_owner][army_unit_type];

		if (valid_image_preexists) {
			army_unit_count_c.style.position = "absolute";
			army_unit_count_c.style.left = `${unit_image_data.width/2}px`;
			army_unit_count_c.style.top = `${(unit_image_data.height/2) - 10}px`;
		
			army_unit_count_r.style.position = "absolute";
			army_unit_count_r.style.left = `${unit_image_data.width/2}px`;
			army_unit_count_r.style.top = `${(unit_image_data.height/2) - 10}px`;

			army_unit_count_c.style.color = "#FFFFFF";
			army_unit_count_c.style.fontWeight = "bold";
			army_unit_count_c.innerText = 0;

			army_unit_count_r.style.color = "#FFFFFF";
			army_unit_count_r.style.fontWeight = "bold";
			army_unit_count_r.innerText = 0;
			// army_unit_count_r.innerText = new_army_data.unit_ids.length;	
		} 

		army_div_c.appendChild(army_unit_count_c);
		army_div_r.appendChild(army_unit_count_r);
		
		army_div.appendChild(army_unit_count);
	} else {
		tile_unit_container_divs[new_army_location].appendChild(army_div);
		army_div.appendChild(army_unit_count);
	}
}
function unitChangeArmies(original_army_id, new_army_id, units_to_move, destroy_original, add_to_end) {
	removeUnitsToArmyDisplay(units_to_move, destroy_original);
	for (var units_to_move_num = 0; units_to_move_num < units_to_move.length; units_to_move_num++) {
		const unit_id_here = units_to_move[units_to_move_num];
		units_per_id[unit_id_here]["army"] = new_army_id;
		units_per_id[unit_id_here]["location"] = armies_per_id[new_army_id]["location"];
		armies_per_id[original_army_id]["unit_ids"].splice(armies_per_id[original_army_id]["unit_ids"].indexOf(unit_id_here), 1);
		if (add_to_end) {
			armies_per_id[new_army_id]["unit_ids"].push(unit_id_here);
		}
	}
	if (add_to_end) {
		addUnitsToArmyDisplay(units_to_move); 
	}
}
function addUnitsToArmy(new_army_id, units_to_add) {
	console.log(new_army_id);
	console.log(units_to_add);
	for (var unit_to_add_num in units_to_add) {
		const unit_id_here = units_to_add[unit_to_add_num];
		units_per_id[unit_id_here]["army"] = new_army_id;
		units_per_id[unit_id_here]["location"] = armies_per_id[new_army_id]["location"];
		armies_per_id[new_army_id]["unit_ids"].push(unit_id_here);
	}
	addUnitsToArmyDisplay(units_to_add); 
}
function changeUnitsMovement(units_to_change, movement_points) {
	for (var units_to_change_num = 0; units_to_change_num < units_to_change.length; units_to_change_num++) {
		const unit_id_here = units_to_change[units_to_change_num];
		units_per_id[unit_id_here]["movement_points"] += movement_points;
	} 
}
function changeTileOwner(tile_to_change, to_owner) {
	const tile_color = country_data[to_owner]["color"];
	var tile_image_source = "";
	[_, tile_image_source] = getDataTileColor(tile_imgs[tile_to_change], tile_color);
	tile_imgs[tile_to_change].src = tile_image_source;
	minimap_tile_imgs[tile_to_change].src = tile_image_source;

	if (game_rules["worldwrap"]) {
		tile_l_imgs[tile_to_change].src = tile_image_source;
		tile_r_imgs[tile_to_change].src = tile_image_source;
	}

	var effects_current_turnholder = false;
	
	if (tile_owners[tile_to_change] === current_turn["for"] || to_owner === current_turn["for"]) {
		effects_current_turnholder = true;
	}
	const loser_of_tile = tile_owners[tile_to_change];
	tile_owners[tile_to_change] = to_owner;
	
	calculatePlayerProductionGain(current_turn["for"]);
	calculatePlayerProductionGain(loser_of_tile);

	if (effects_current_turnholder) {
		player_current_production.innerText = `${country_data[current_turn["for"]]["production"]} (+${countries_production[current_turn["for"]]})`;
	}
}
function initiateBattleCosmetics(tile_to_change, attacker, defender, direct_data=-1) {
	const tile_color_1 = country_data[attacker]["color"];
	const tile_color_2 = country_data[defender]["color"];

	var new_tile_battle_image_source;
	if (direct_data !== -1) {
		new_tile_battle_image_source = createTileGradient(tile_imgs[tile_to_change], tile_color_1, tile_color_2, direct_data=direct_data);
	} else {
		new_tile_battle_image_source = createTileGradient(tile_imgs[tile_to_change], tile_color_1, tile_color_2);
	}
	
	tile_imgs[tile_to_change].src = new_tile_battle_image_source;
	
	if (game_rules["worldwrap"]) {
		tile_l_imgs[tile_to_change].src = new_tile_battle_image_source;
		tile_r_imgs[tile_to_change].src = new_tile_battle_image_source;
	}	
}
function clearBattle(location) {
	delete battles[location];
	if (battle_buttons[location] !== undefined) {
		battle_buttons[location].remove();
		delete battle_buttons[location];
	}
}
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
	refreshTurnSection();
}
function selectPartOfEachArmy(selected_unit_groups_temp, chosen_amounts_temp) {
	const selected_unit_groups = selected_unit_groups_temp;
	const chosen_amounts = chosen_amounts_temp;
	
	var next_units_to_add = [];
	for (var chosen_unit_group_id = 0; chosen_unit_group_id < selected_unit_groups.length; chosen_unit_group_id++) {
		const unit_group = selected_unit_groups[chosen_unit_group_id];
		var get_amount = chosen_amounts[chosen_unit_group_id];
		for (var i = 0; i < unit_group.length; i++) {
			if (selected_units.indexOf(unit_group[i]) === -1 && get_amount > 0) {
				next_units_to_add.push(unit_group[i]);
				get_amount -= 1;
				if (get_amount === 0) {
					break;
				}
			}
		}	
	}
	addUnitsToBottomBar(next_units_to_add);
	mapRespondToMouse(-1);
}
function submitSelectedUnits() {
	var selected_amounts_here = [];
	for (var choose_amounts_i = 0; choose_amounts_i < unit_selection_options.length; choose_amounts_i++) {
		selected_amounts_here.push(parseInt(unit_selection_options[choose_amounts_i].value));
	}
	selectPartOfEachArmy(unit_groups_on_select_interface, selected_amounts_here);
	
	units_selected_div_open = false;
	units_selected_section.style.display = "none";
}
function changeResourceAmount(country_to_change, new_amount) {
	country_data[country_to_change]["production"] = new_amount;
	// Potential interface changes when this occurs	
	country_stats_table_elements[country_to_change]["pu"].innerText = new_amount;
}

function addProductionUnits(country, purchased_units) {
	// TODO For now lets assume that this country is the current purchasing country. We need to add content for menus regardless but lets do that later.
	if (country_players[country] != account) {
		return;
	}
		
	new_units_purchased_section.innerHTML = "";
	rightbar_production_divs = {};

	for (var purchased_unit in purchased_units) {
		if (purchased_units[purchased_unit] === 0) {
			continue;
		}
		//const new_unit_div = drawUnitSprite(unit_id=-1, owner=country, unit_type=production_rules[purchased_production]["image"], count=purchased_units[purchased_production]);
		const new_unit_div = drawUnitSprite(unit_id=-1, owner=country, unit_type=purchased_unit, count=purchased_units[purchased_unit]);
		new_unit_div.style.top = "0px";
		rightbar_production_divs[purchased_unit] = new_unit_div;
		new_units_purchased_section.appendChild(new_unit_div);
	}
}
function removeProductionUnits(country, unit_type, amount) {
	// TODO For now lets assume that this country is the current purchasing country. We need to add content for menus regardless but lets do that later.
	if (country_players[country] != account) {
		return;
	}

	countries_current_purchases_placement[country][unit_type] -= amount;
	if (countries_current_purchases_placement[country][unit_type] === 0) {
		rightbar_production_divs[unit_type].remove();
	} else {
		rightbar_production_divs[unit_type].children[0].innerText = countries_current_purchases_placement[country][unit_type];
	}
}

function calculatePlayerProductionGain(for_country) {
	var production_gain = 0;

	for (var tile_id_num in tile_owners) {
		if (tile_owners[tile_id_num] === for_country) {
			production_gain += tile_data[tile_id_num]["value"];
		}
	}

	// We might as well use this for an updated measure
	countries_production[for_country] = production_gain;
	
	country_stats_table_elements[for_country]["production"].innerText = production_gain;
	
	const this_player = country_players[for_country];

	if (this_player !== undefined) {	
		var calculated_production = 0;

		for (const country_num in player_countries[this_player]) {
			const this_country = player_countries[this_player][country_num];
		
			calculated_production += countries_production[this_country]; 
		}
	
		players_production_table_elements[this_player].innerText = calculated_production;
	}

	return production_gain;
}
function removeUnitsToArmyDisplay(units_to_remove, destroy_original = false) {
	// Because this function uses the army values for these units, it needs to be done first before and units/armies are deleted.
	for (var this_unit_id = 0; this_unit_id < units_to_remove.length; this_unit_id++) {
		const unit_id = units_to_remove[this_unit_id];
		const army_size_value = parseInt(army_divs[units_per_id[unit_id]["army"]].children[1].innerText) - 1;
		army_divs[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;
	
		if (game_rules["worldwrap"]) {
			army_divs_l[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;
			army_divs_r[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;
		}

		if (army_size_value === 0) {
			if (destroy_original) {
				army_divs[units_per_id[unit_id]["army"]].remove();
				army_images[units_per_id[unit_id]["army"]].remove();
				if (game_rules["worldwrap"]) {	
					army_divs_l[units_per_id[unit_id]["army"]].remove();
					army_divs_r[units_per_id[unit_id]["army"]].remove();
				}
			} else {
				army_divs[units_per_id[unit_id]["army"]].style.display = "none";
				if (game_rules["worldwrap"]) {
					army_divs_l[units_per_id[unit_id]["army"]].style.display = "none";
					army_divs_r[units_per_id[unit_id]["army"]].style.display = "none";
				}
			}
		} 
		else if (army_size_value === 1) {
			army_divs[units_per_id[unit_id]["army"]].children[1].style.display = "none";
			if (game_rules["worldwrap"]) {
				army_divs_l[units_per_id[unit_id]["army"]].children[1].style.display = "none";
				army_divs_r[units_per_id[unit_id]["army"]].children[1].style.display = "none";
			}		
		}
		else {
			army_divs[units_per_id[unit_id]["army"]].children[1].style.removeProperty("display");
			if (game_rules["worldwrap"]) {
				army_divs_l[units_per_id[unit_id]["army"]].style.removeProperty("display");
				army_divs_r[units_per_id[unit_id]["army"]].style.removeProperty("display");
			}
		}
	}
}
function addUnitsToArmyDisplay(units_to_add) {
	for (var this_unit_id = 0; this_unit_id < units_to_add.length; this_unit_id++) {
		const unit_id = units_to_add[this_unit_id];
		const unit_army_div = army_divs[units_per_id[unit_id]["army"]];

		if (unit_army_div.style.display === "none") {
			unit_army_div.style.removeProperty("display");
			if (game_rules["worldwrap"]) {
				army_divs_l[units_per_id[unit_id]["army"]].style.removeProperty("display");
				army_divs_r[units_per_id[unit_id]["army"]].style.removeProperty("display");
			}
		}

		const army_size_value = parseInt(unit_army_div.children[1].innerText) + 1;
		unit_army_div.children[1].innerText = army_size_value;
		
		if (game_rules["worldwrap"]) {
			army_divs_l[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;
			army_divs_r[units_per_id[unit_id]["army"]].children[1].innerText = army_size_value;	
		}

		if (army_size_value === 1) {
			unit_army_div.children[1].style.display = "none";
			if (game_rules["worldwrap"]) {
				army_divs_l[units_per_id[unit_id]["army"]].children[1].style.display = "none";
				army_divs_r[units_per_id[unit_id]["army"]].children[1].style.display = "none";
			}
		} else {
			unit_army_div.children[1].style.removeProperty("display");
			if (game_rules["worldwrap"]) {
				army_divs_l[units_per_id[unit_id]["army"]].style.removeProperty("display");
				army_divs_r[units_per_id[unit_id]["army"]].style.removeProperty("display");
			}
		}
	}
}

function getMaxSelectionOfUnits() {
	for (var option_num in unit_selection_options) {
		var unit_selection_option = unit_selection_options[option_num];

		unit_selection_option.value = parseInt(unit_selection_option.max); 
	}
}
function getMaxOfCasualties() {	
	// Or by hitpoints first by which only units with extra hitpoints are hit initially
	var ordered_options_by_cost = [];
	
	var sum_of_selected_options = 0;
	for (var army_id_here in casualty_selection_options) {
		sum_of_selected_options += parseInt(casualty_selection_options[army_id_here].value);
		
		ordered_options_by_cost.push({"option": casualty_selection_options[army_id_here], "cost": units_value[armies_per_id[army_id_here]["unit_type"]]});
	}
	ordered_options_by_cost.sort(function(a, b) {return a.cost - b.cost});

	var units_left_to_select = casualty_selection_div_amount - sum_of_selected_options;

	while (units_left_to_select > 0) {
		for (var casualty_selection_option_num in ordered_options_by_cost) {
			const casualty_selection_option = ordered_options_by_cost[casualty_selection_option_num];

			const current_value = parseInt(casualty_selection_option.option.value);
			const max_value = parseInt(casualty_selection_option.option.max);

			if (units_left_to_select > max_value - current_value) {
				casualty_selection_option.option.value = max_value;
				units_left_to_select -= max_value - current_value; 
			} else {
				casualty_selection_option.option.value = max_value - ((max_value - current_value) - units_left_to_select);
				units_left_to_select = 0;
			}
		}
	}
	// Gonna assume its always valid when this is done
	select_casualties_submit.disabled = false;
	casualty_selection_holder_info.style.display = "none";
}
function calculateUnitValue() {
	for (var unit_type in units_template_data) {
		var cost_here = undefined;

		for (var production_rule in production_rules) {
			var provides_here = production_rules[production_rule]["provides"];

			for (var num_index in provides_here) {
				if (unit_type === provides_here[num_index][0]) {
					cost_here = production_rules[production_rule]["cost"];
					break;
				}
			}
			if (cost_here !== undefined) {
				units_value[unit_type] = cost_here;
				break;
			}
		}
		if (cost_here === undefined) {
			units_value[unit_type] = 1;
		}
	}
}
