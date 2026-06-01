// Functions placeDiceRolls(), battleDeleteUnits() are in battles.js

function moveArmy(army_id, to_tile) {
	tile_unit_container_divs[to_tile].appendChild(army_divs[army_id]);
	
	const army_units = armies_per_id[army_id]["unit_ids"];
	for (var unit_in_army_num = 0; unit_in_army_num < army_units.length; unit_in_army_num++) {
		units_per_id[army_units[unit_in_army_num]]["location"] = to_tile;
	}
	
	const original_army_location = armies_per_tile[armies_per_id[army_id]["location"]];
	original_army_location.splice(original_army_location.indexOf(army_id), 1);
	armies_per_tile[to_tile].push(army_id);
}
function createArmy(new_army_id, new_army_data) {
	const new_army_location = new_army_data["location"];
	const army_owner = new_army_data["owner"];
	const army_unit_type = new_army_data["unit_type"];
	
	armies_per_tile[new_army_location].push(new_army_id);
	armies_per_id[new_army_id] = {"location": new_army_location, "owner": army_owner, "unit_type": army_unit_type, "hitpoints": new_army_data["hitpoints"], "unit_ids": []};
	
	const army_div = document.createElement("div");
	const army_image = document.createElement("img");
	const army_unit_count = document.createElement("h5");
	
	army_image.src = `static/games/${game_folder}/units/${army_owner}/${army_unit_type}.png`;
	army_image.classList.add("ignorepointerevents");
	
	if (!(army_unit_type in unit_images)) {
		// Technoically can get stuff from here
		const unit_data_image = new Image();
		
		unit_data_image.onload = function() {
			[unit_image_data, hovered_source] = getDataTileColor(unit_data_image, -1, modifier=30);
			unit_images[army_unit_type] = unit_image_data;
			hovered_unit_images[army_unit_type] = hovered_source;
			army_unit_count.classList.add("ignorepointerevents");
			army_unit_count.style.position = "absolute";
			army_unit_count.style.left = `${unit_image_data.width/2}px`;
			army_unit_count.style.top = `${(unit_image_data.height/2) - 10}px`;
			
		}
			
		unit_data_image.src = `static/games/${game_folder}/units/${army_owner}/${army_unit_type}.png`;
	} else {
		army_unit_count.classList.add("ignorepointerevents");
		army_unit_count.style.position = "absolute";
		army_unit_count.style.left = `${unit_images[army_unit_type].width/2}px`;
		army_unit_count.style.top = `${(unit_images[army_unit_type].height/2) - 10}px`;
	}
	
	army_unit_count.style.color = "#FFFFFF";
	army_unit_count.style.fontWeight = "bold";
	army_unit_count.innerText = "0";
	
	army_div.style.position = "relative";
	army_div.style.zIndex = "3";
	army_div.id = new_army_id;
	
	army_images[new_army_id] = army_image;
	army_divs[new_army_id] = army_div;
	
	army_div.appendChild(army_image);
	army_div.appendChild(army_unit_count);
	tile_unit_container_divs[new_army_location].appendChild(army_div);
}
function unitChangeArmies(original_army_id, new_army_id, units_to_move, destroy_original) {
	removeUnitsToArmyDisplay(units_to_move, destroy_original);
	for (var units_to_move_num = 0; units_to_move_num < units_to_move.length; units_to_move_num++) {
		const unit_id_here = units_to_move[units_to_move_num];
		units_per_id[unit_id_here]["army"] = new_army_id;
		units_per_id[unit_id_here]["location"] = armies_per_id[new_army_id]["location"];
		armies_per_id[original_army_id]["unit_ids"].splice(armies_per_id[original_army_id]["unit_ids"].indexOf(unit_id_here), 1);
		armies_per_id[new_army_id]["unit_ids"].push(unit_id_here);
	}
	addUnitsToArmyDisplay(units_to_move); 
}
function addUnitsToArmy(new_army_id, units_to_add) {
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

	var effects_current_turnholder = false;
	
	if (tile_owners[tile_to_change] === current_turn["for"] || to_owner === current_turn["for"]) {
		effects_current_turnholder = true;
	}
	tile_owners[tile_to_change] = to_owner;

	if (effects_current_turnholder) {
		player_current_production.innerText = `${country_data[current_turn["for"]]["production"]} (+${calculatePlayerProductionGain(current_turn["for"])})`;
	}
}
function initiateBattleCosmetics(tile_to_change, attacker, defender, direct_data=-1) {
	const tile_color_1 = country_data[attacker]["color"];
	const tile_color_2 = country_data[defender]["color"];
	if (direct_data !== -1) {
		tile_imgs[tile_to_change].src = createTileGradient(tile_imgs[tile_to_change], tile_color_1, tile_color_2, direct_data=direct_data);
	} else {
		tile_imgs[tile_to_change].src = createTileGradient(tile_imgs[tile_to_change], tile_color_1, tile_color_2);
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
	current_turn = new_turn;
	current_round = new_round;
	current_round_text.innerText = `Round: ${current_round}`;	
	is_current_turn = (account == players_countries[current_turn["for"]]);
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
}

function addProductionUnits(country, purchased_units) {
	// TODO For now lets assume that this country is the current purchasing country. We need to add content for menus regardless but lets do that later.
	if (players_countries[country] != account) {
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
	if (players_countries[country] != account) {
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

	return production_gain;
}
