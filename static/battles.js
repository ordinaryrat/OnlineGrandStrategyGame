function battleSelectCasualties(battle_location, side) {
	// We need to initialize the panel with all current units
	// We can use open_battle_info which should have a copy of this. However, if it doesn't this will probably cause this to not be updated.
	
	// Also we will have the one global battle defender/attacker manage armies of other countries/players in this battle that are on the same side.
	
	// Will assume if the command is given to open this panel, that it is legitimate (no need to check for cases where it should be immediately closed).
	casualty_selection_div.style.display = "flex";
	

	var armies_to_show = [];
	if (side === 0) {
		for (var attacking_country in open_battle_info["attackers"]) {
			armies_to_show = armies_to_show.concat(open_battle_info["attackers"][attacking_country]); // So concatenates with all armies from this country
		}	
	} else  {
		for (var defending_country in open_battle_info["defenders"]) {
			armies_to_show = armies_to_show.concat(open_battle_info["defenders"][defending_country]); 
		}
	}

	// Nice thing is that we only need to go off armies here, not individual units
	for (var army_to_show_i = 0; army_to_show_i < armies_to_show.length; army_to_show_i++) {
		const new_army_selection_panel_div = document.createElement("div");

		// This panel will contain the unit and the image TODO
	}		
}
function submitSelectedCasualties() {
	casualty_selection_div.style.display = "none";
	// TODO actually submit
}
async function openBattle(battle_location, battle_here) {
	// First check if no attackers/defenders at start of battle (in which case no interface is opened)
	open_battle_info = battle_here;
	console.log(battle_location);
	if (Object.keys(battle_here["attackers"]).length == 0 || Object.keys(battle_here["defenders"]).length == 0 ) {
		socket.emit("progress_battle", 
			({
				game: game_id,
				account: account,
				battle_location: battle_location
			})
		);
		endBattle(battle_location);
		
		// TODO play sound ?
	} else {
		// Now this means that it is actual battle
		initializeBattlePanel(battle_location, battle_here);
	}
}

function initializeBattlePanel(battle_location, battle_info) {
	battle_holder_div.style.display = "flex";
	current_battle_open = battle_location;
	
	const game_div_bounding_rect = game_div.getBoundingClientRect();
	const battle_holder_div_bounding_rect = battle_holder_div.getBoundingClientRect();
		
	const interface_scale = parseFloat(battle_holder_div.style.scale);
	battle_holder_div.style.left = `${(((game_div_bounding_rect.left + game_div_bounding_rect.width) - battle_holder_div_bounding_rect.width) + (game_div_bounding_rect.left))/2 - (400 * (1 - interface_scale))}px`;
	battle_holder_div.style.top = `${(((game_div_bounding_rect.top + game_div_bounding_rect.height) - battle_holder_div_bounding_rect.height) + (game_div_bounding_rect.top))/2 - (300 * (1 - interface_scale))}px`;
	
	battle_section_title.innerText = `Battle in ${tile_names[battle_location]}`;
	
	battle_attacker_flag_image.src = `static/games/${game_folder}/flags/${country_data[battle_info["attacking_country"]]["flag"]}`;
	battle_defender_flag_image.src = `static/games/${game_folder}/flags/${country_data[battle_info["defending_country"]]["flag"]}`;
	
	// var attackers_in_battle = {};
	// var defenders_in_battle = {};
	
	// for (var attacker_army_i = 0; attacker_army_i < battle_info["attackers"].length; attacker_army_i++) {
		// const this_owner_here = armies_per_id[battle_info["attackers"][attacker_army_i]]["owner"];
		// if (attackers_in_battle[this_owner_here] == undefined) {
			// attackers_in_battle[this_owner_here] = [];
		// }
		// attackers_in_battle[this_owner_here].push(armies_per_id[battle_info["attackers"][attacker_army_i]]);
	// }
	// for (var defender_army_i = 0; defender_army_i < battle_info["defenders"].length; defender_army_i++) {
		// const this_owner_here = armies_per_id[battle_info["defenders"][defender_army_i]]["owner"];
		// if (defenders_in_battle.indexOf(this_owner_here) === -1) {
			// defenders_in_battle.push(this_owner_here);
		// }
	// }
	// console.log(attackers_in_battle);
	battle_attacker_images_div.innerHTML = "";
	battle_attacker_images_div.innerHTML = "";
	for (var attacker_country in battle_info["attackers"]) {
		battle_attacker_units_divs[attacker_country] = {};
		
		const attacker_section_div = document.createElement("div");
		
		const new_flag_image = new Image();
		new_flag_image.src = `static/games/${game_folder}/flags/${country_data[attacker_country]["flag"]}`;
		new_flag_image.width = 45;
		new_flag_image.height = 27;
		
		attacker_section_div.appendChild(new_flag_image);
		
		const attacker_section_units_div = document.createElement("div");
		
		for (var attacker_army_i = 0; attacker_army_i < battle_info["attackers"][attacker_country].length; attacker_army_i++) {	
			const this_army = armies_per_id[battle_info["attackers"][attacker_country][attacker_army_i]];
			
			const new_unit_battle_div = document.createElement("div");
			const new_unit_battle_image = document.createElement("img");
			const new_unit_battle_count_text = document.createElement("h5");
			
			new_unit_battle_div.classList.add("unitsbattlediv");
			
			new_unit_battle_image.src = `static/games/${game_folder}/units/${this_army["owner"]}/${this_army["unit_type"]}.png`;
			
			new_unit_battle_count_text.style.position = "absolute";
			new_unit_battle_count_text.style.left = `${unit_images[this_army["unit_type"]].width/2}px`;
			new_unit_battle_count_text.style.top = `${(unit_images[this_army["unit_type"]].height/2) - 10}px`;
			new_unit_battle_count_text.style.color = "#FFFFFF";
			new_unit_battle_count_text.innerText = this_army["unit_ids"].length;
			
			new_unit_battle_div.appendChild(new_unit_battle_count_text);
			new_unit_battle_div.appendChild(new_unit_battle_image);		
			
			attacker_section_units_div.appendChild(new_unit_battle_div);
			battle_attacker_units_divs[attacker_country][battle_info["attackers"][attacker_country][attacker_army_i]] = new_unit_battle_div;
			
			attacker_section_div.appendChild(attacker_section_units_div);
		}
		battle_attacker_images_div.appendChild(attacker_section_div);
	}
	
	battle_defender_images_div.innerHTML = "";
	for (var defender_country in battle_info["defenders"]) {
		battle_defender_units_divs[defender_country] = {};
		const defender_section_div = document.createElement("div");
		
		const new_flag_image = new Image();
		new_flag_image.src = `static/games/${game_folder}/flags/${country_data[defender_country]["flag"]}`;
		new_flag_image.width = 45;
		new_flag_image.height = 27;
		
		defender_section_div.appendChild(new_flag_image);
		
		const defender_section_units_div = document.createElement("div");
		
		for (var defender_army_i = 0; defender_army_i < battle_info["defenders"][defender_country].length; defender_army_i++) {	
			const this_army = armies_per_id[battle_info["defenders"][defender_country][defender_army_i]];
			
			const new_unit_battle_div = document.createElement("div");
			const new_unit_battle_image = document.createElement("img");
			const new_unit_battle_count_text = document.createElement("h5");
			
			new_unit_battle_div.classList.add("unitsbattlediv");
			
			new_unit_battle_image.src = `static/games/${game_folder}/units/${this_army["owner"]}/${this_army["unit_type"]}.png`;
			
			new_unit_battle_count_text.style.position = "absolute";
			new_unit_battle_count_text.style.left = `${unit_images[this_army["unit_type"]].width/2}px`;
			new_unit_battle_count_text.style.top = `${(unit_images[this_army["unit_type"]].height/2) - 10}px`;
			new_unit_battle_count_text.style.color = "#FFFFFF";
			new_unit_battle_count_text.innerText = this_army["unit_ids"].length;
			
			new_unit_battle_div.appendChild(new_unit_battle_count_text);
			new_unit_battle_div.appendChild(new_unit_battle_image);		
			
			defender_section_units_div.appendChild(new_unit_battle_div);
			battle_defender_units_divs[defender_country][battle_info["defenders"][defender_country][defender_army_i]] = new_unit_battle_div;
			
			defender_section_div.appendChild(defender_section_units_div);
		}
		battle_defender_images_div.appendChild(defender_section_div);
	}
	attacker_casualty_section.innerHTML = "";
	defender_casualty_section.innerHTML = "";
	attacker_dice_roll_section.innerHTML = "";
	defender_dice_roll_section.innerHTML = "";
	defender_dice_roll_section.style.removeProperty("transition");
	defender_dice_roll_section.style.opacity = "0";
	attacker_dice_roll_section.style.removeProperty("transition");
	attacker_dice_roll_section.style.opacity = "0";

	if (battle_info["round"] % 2 === 0 && players_countries[battle_info["attacking_country"]] == account || battle_info["round"] % 2 === 1 && players_countries[battle_info["defending_country"]] == account ) { // For now we can have that both cases we continue the battle.
		continuebattlebutton.style.display = "flex";
		continuebattlebutton.innerText = "Roll";
	} else {
		continuebattlebutton.style.display = "none";
	}
	continuebattlebutton.onclick = function() {
		console.log(`current_battle_open: ${current_battle_open}`);
		progressBattle(current_battle_open);
	};
}

function progressBattle(battle_location) {
	// Occurs when progress battle button clicked		
	socket.emit("progress_battle", 
		({
			game: game_id,
			account: account,
			battle_location: battle_location
		})
	);
}
function incrementBattleTurn(battle_location, battle_over) {
	if (battle_over) {
		continuebattlebutton.style.display = "flex";
		continuebattlebutton.innerText = "Battle Over (click to continue)";
		continuebattlebutton.onclick = function() {
			endBattle(battle_location);
		};
	} else {
		open_battle_info["round"] += 1;
		if (open_battle_info["round"] % 2 === 0 && players_countries[open_battle_info["attacking_country"]] == account || open_battle_info["round"] % 2 === 1 && players_countries[open_battle_info["defending_country"]] == account ) { 
			continuebattlebutton.style.display = "flex";
			continuebattlebutton.innerText = "Roll";
		} else {
			continuebattlebutton.style.display = "none";
		}
	}
}

function endBattle(battle_location) {
	battle_holder_div.style.display = "none";
	current_battle_open = -1;
	
	if (battle_buttons[battle_location] != undefined) {
		battle_buttons[battle_location].remove();
		delete battle_buttons[battle_location];
		
		if (battle_buttons.length === 0) {
			endTurn();
		}
	}
}

function placeDiceRolls(dice_rolls, required_dice_rolls, current_turn) {
	var add_to_div;
	if (current_turn === 0) { // remember if this function is called, this is already the current battle anyways
		add_to_div = attacker_dice_roll_section;
		defender_dice_roll_section.style.removeProperty("transition");
		defender_dice_roll_section.style.opacity = "0";
	} else {
		add_to_div = defender_dice_roll_section;
		attacker_dice_roll_section.style.removeProperty("transition");
		attacker_dice_roll_section.style.opacity = "0";
	}
	add_to_div.innerHTML = "";
	
	var hits = 0;
	for (var dice_roll_i = 0; dice_roll_i < dice_rolls.length; dice_roll_i++) {
		var this_roll = dice_rolls[dice_roll_i];
		
		var new_dice_image = new Image();
		new_dice_image.height = 35;
		
		var dice_image_string = `${dice_rolls[dice_roll_i]}.png`;
		if (dice_rolls[dice_roll_i] <= required_dice_rolls[dice_roll_i]) {
			dice_image_string = `${dice_rolls[dice_roll_i]}_hit.png`;
			hits++;
		}
		
		if (custom_dice) {
			new_dice_image.src = `static/games/${game_folder}/dice/${dice_image_string}`;
		} else {
			new_dice_image.src = `static/media/defaults/dice/${dice_image_string}`;
		}
		add_to_div.appendChild(new_dice_image);
	}
	add_to_div.style.transition = "opacity 0.8s";
	add_to_div.style.opacity = "1";
	
	var ender = "s";
	if (hits == 1) {
		ender = "";
	}
	if (current_turn === 0) {
		attacker_dice_hits.innerText = `${hits} Hit${ender}`;
	} else {
		defender_dice_hits.innerText = `${hits} Hit${ender}`;
	}
}

function battleDeleteUnits(battle_location, units_to_remove, side) {
	if (current_battle_open === battle_location) {
		for (var unit_to_remove_i = 0; unit_to_remove_i < units_to_remove.length; unit_to_remove_i++) {
			var unit_to_remove = units_to_remove[unit_to_remove_i];
			
			var from_army = units_per_id[unit_to_remove]["army"];
			
			if (side === 1) {
				const unit_count_here = parseInt(battle_attacker_units_divs[armies_per_id[from_army]["owner"]][from_army].children[0].innerText) - 1;
				
				battle_attacker_units_divs[armies_per_id[from_army]["owner"]][from_army].children[0].innerText = unit_count_here;
				
				if (unit_count_here == 0) {
					battle_attacker_units_divs[armies_per_id[from_army]["owner"]][from_army].remove();
				}
				
				if (casualties_attacker_units_divs[armies_per_id[from_army]["owner"]] === undefined) {
					casualties_attacker_units_divs[armies_per_id[from_army]["owner"]] = {};
				}
				if (casualties_attacker_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] === undefined) {
					const this_army = armies_per_id[from_army];
					
					const new_unit_battle_div = document.createElement("div");
					const new_unit_battle_image = document.createElement("img");
					const new_unit_battle_count_text = document.createElement("h5");
					
					new_unit_battle_div.classList.add("unitsbattlediv");
					new_unit_battle_div.style.top =  "0px";
					
					new_unit_battle_image.src = `static/games/${game_folder}/units/${this_army["owner"]}/${this_army["unit_type"]}.png`;
					
					new_unit_battle_count_text.style.position = "absolute";
					new_unit_battle_count_text.style.left = `${unit_images[this_army["unit_type"]].width/2}px`;
					new_unit_battle_count_text.style.top = `${(unit_images[this_army["unit_type"]].height/2) - 10}px`;
					new_unit_battle_count_text.style.color = "#FFFFFF";
					new_unit_battle_count_text.innerText = "1";
					
					new_unit_battle_div.appendChild(new_unit_battle_count_text);
					new_unit_battle_div.appendChild(new_unit_battle_image);		
					
					attacker_casualty_section.appendChild(new_unit_battle_div);
					
					casualties_attacker_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] = new_unit_battle_div;
				} else {
					const this_cas_div = casualties_attacker_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]];
					const army_count_here = parseInt(this_cas_div.children[0].innerText);
					this_cas_div.children[0].innerText = army_count_here + 1;
				}
			} 
			else {
				const unit_count_here = parseInt(battle_defender_units_divs[armies_per_id[from_army]["owner"]][from_army].children[0].innerText) - 1;
				
				battle_defender_units_divs[armies_per_id[from_army]["owner"]][from_army].children[0].innerText = unit_count_here;
				
				if (unit_count_here == 0) {
					battle_defender_units_divs[armies_per_id[from_army]["owner"]][from_army].remove();
				}
				
				if (casualties_defender_units_divs[armies_per_id[from_army]["owner"]] === undefined) {
					casualties_defender_units_divs[armies_per_id[from_army]["owner"]] = {};
				}
				if (casualties_defender_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] === undefined) {
					const this_army = armies_per_id[from_army];
					
					const new_unit_battle_div = document.createElement("div");
					const new_unit_battle_image = document.createElement("img");
					const new_unit_battle_count_text = document.createElement("h5");
					
					// new_unit_battle_div.style.position = "relative";
					// new_unit_battle_div.style.maxHeight = "70px";
					new_unit_battle_div.classList.add("unitsbattlediv");
					new_unit_battle_div.style.top =  "0px";
					
					new_unit_battle_image.src = `static/games/${game_folder}/units/${this_army["owner"]}/${this_army["unit_type"]}.png`;
					
					new_unit_battle_count_text.style.position = "absolute";
					new_unit_battle_count_text.style.left = `${unit_images[this_army["unit_type"]].width/2}px`;
					new_unit_battle_count_text.style.top = `${(unit_images[this_army["unit_type"]].height/2) - 10}px`;
					new_unit_battle_count_text.style.color = "#FFFFFF";
					new_unit_battle_count_text.innerText = "1";
					
					new_unit_battle_div.appendChild(new_unit_battle_count_text);
					new_unit_battle_div.appendChild(new_unit_battle_image);		
					
					defender_casualty_section.appendChild(new_unit_battle_div);
					
					casualties_defender_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] = new_unit_battle_div;
				} else {
					const this_cas_div = casualties_defender_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]];
					const army_count_here = parseInt(this_cas_div.children[0].innerText);
					this_cas_div.children[0].innerText = army_count_here + 1;
				}
			}
		}
	}
	removeUnitsToArmyDisplay(units_to_remove, destroy_original = true);
	for (var unit_to_remove_i = 0; unit_to_remove_i < units_to_remove.length; unit_to_remove_i++) {
		var unit_to_remove = units_to_remove[unit_to_remove_i];
		
		var from_army = units_per_id[unit_to_remove]["army"];
		
		armies_per_id[from_army]["unit_ids"].splice(armies_per_id[from_army]["unit_ids"].indexOf(unit_to_remove), 1);
		if (armies_per_id[from_army]["unit_ids"].length == 0) {
			armies_per_tile[armies_per_id[from_army]["location"]].splice(armies_per_tile[armies_per_id[from_army]["location"]].indexOf(from_army), 1);
			delete armies_per_id[from_army];
		}
	}
}
