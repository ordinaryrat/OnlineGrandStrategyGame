function battleSelectCasualties(battle_location, select_amount, side) {
	// We need to initialize the panel with all current units
	// We can use open_battle_info which should have a copy of this. However, if it doesn't this will probably cause this to not be updated.
	
	// Also we will have the one global battle defender/attacker manage armies of other countries/players in this battle that are on the same side.
	
	// Will assume if the command is given to open this panel, that it is legitimate (no need to check for cases where it should be immediately closed).
	casualty_selection_div.style.display = "flex";
	casualty_selection_div_open = true;	

	casualty_selection_div_amount = select_amount;

	var casualty_armies_to_show = [];
	select_casualties_section_div.innerHTML = "";
	casualty_selection_options = {};

	var ender_here_1 = "ies";
	var ender_here_2 = "s";

	if (select_amount == 1) {
		ender_here_1 = "y";
		ender_here_2 = "";
	}
	casualty_selection_div_title.innerText = `Select ${select_amount} Casualt${ender_here_1}`;
	casualty_selection_holder_info.innerText = `Select ${select_amount} more unit${ender_here_2}...`;
	
	// TODO now assuming we have some default unit selection at some point, this next line should be removed
	casualty_selection_holder_info.display = "none";

	if (side === 1) {
		for (var attacking_country in open_battle_info["attackers"]) {
			casualty_armies_to_show = casualty_armies_to_show.concat(open_battle_info["attackers"][attacking_country]); // So concatenates with all armies from this country
		}	
	} else  {
		for (var defending_country in open_battle_info["defenders"]) {
			casualty_armies_to_show = casualty_armies_to_show.concat(open_battle_info["defenders"][defending_country]); 
		}
	}

	// Nice thing is that we only need to go off armies here, not individual units
	for (var army_to_show_i = 0; army_to_show_i < casualty_armies_to_show.length; army_to_show_i++) {
		const this_army_id_here = casualty_armies_to_show[army_to_show_i];
		const new_army_selection_panel_div = document.createElement("div");
		const new_army_selection_number_input = document.createElement("input");
	
		const select_max_of_unit_type_button = document.createElement("button");
		const select_min_of_unit_type_button = document.createElement("button");

		new_army_selection_panel_div.classList.add("armycasselectionpanel");
	
		const new_army_selection_image = drawUnitSprite(this_army_id_here);		

		new_army_selection_number_input.style.position = "relative";
		new_army_selection_number_input.style.left = "10px";

		new_army_selection_image.style.left = "5px";
		new_army_selection_image.style.top = "0px";
		
		new_army_selection_number_input.type = "number";
		new_army_selection_number_input.max = `${armies_per_id[this_army_id_here]["unit_ids"].length}`;	
		new_army_selection_number_input.min = "0";
		new_army_selection_number_input.value = "0";

		new_army_selection_number_input.style.width = "30px";
		new_army_selection_number_input.style.height = "15px";
		
		new_army_selection_number_input.classList.add("getpointerevents");
		select_max_of_unit_type_button.classList.add("getpointerevents");
		select_min_of_unit_type_button.classList.add("getpointerevents");
		
		casualty_selection_options[this_army_id_here] = new_army_selection_number_input;		
		select_max_of_unit_type_button.innerText = "Max";
		select_max_of_unit_type_button.style.position = "relative";
		select_max_of_unit_type_button.style.left = "30px";
		select_max_of_unit_type_button.style.width = "40px";
		select_max_of_unit_type_button.style.height = "20px";
		
		select_min_of_unit_type_button.innerText = "Min";
		select_min_of_unit_type_button.style.position = "relative";
		select_min_of_unit_type_button.style.left = "30px";
		select_min_of_unit_type_button.style.width = "40px";
		select_min_of_unit_type_button.style.height = "20px";
		
		select_min_of_unit_type_button.onclick = function() {
			var new_value = 0;
			
			var sum_of_selected_options = 0;
			for (var army_id_here in casualty_selection_options) {
				if (army_id_here !== this_army_id_here) {
					sum_of_selected_options += parseInt(casualty_selection_options[army_id_here].value);
				}
			}
				
			casualty_selection_options[this_army_id_here].value = new_value;
			
			var ender_here = "s";
			if (select_amount - (sum_of_selected_options + new_value) == 1) {
				ender_here = "";
			}
			casualty_selection_holder_info.innerText = `Select ${select_amount - (sum_of_selected_options + new_value)} more unit${ender_here}...`;
		
			if (sum_of_selected_options + new_value === select_amount) {
				select_casualties_submit.disabled = false;
				casualty_selection_holder_info.style.display = "none";
			} else {
				select_casualties_submit.disabled = true;
				casualty_selection_holder_info.style.removeProperty("display");
			}
		}
		select_max_of_unit_type_button.onclick = function() {
			var new_value = 0;
			
			var sum_of_selected_options = 0;
			for (var army_id_here in casualty_selection_options) {
				if (army_id_here === this_army_id_here) {
					new_value = parseInt(casualty_selection_options[army_id_here].value);
				} else{
					sum_of_selected_options += parseInt(casualty_selection_options[army_id_here].value);
				}
			}
				
			new_value = armies_per_id[this_army_id_here]["unit_ids"].length;

			if (sum_of_selected_options + new_value > select_amount) {
				new_value = select_amount - sum_of_selected_options;
			}

			casualty_selection_options[this_army_id_here].value = new_value;
			
			var ender_here = "s";
			if (select_amount - (sum_of_selected_options + new_value) == 1) {
				ender_here = "";
			}
			casualty_selection_holder_info.innerText = `Select ${select_amount - (sum_of_selected_options + new_value)} more unit${ender_here}...`;
		
			if (sum_of_selected_options + new_value === select_amount) {
				select_casualties_submit.disabled = false;
				casualty_selection_holder_info.style.display = "none";
			} else {
				select_casualties_submit.disabled = true;
				casualty_selection_holder_info.style.removeProperty("display");
			}
		}

		new_army_selection_number_input.onchange = function() {
			var new_value = parseInt(this.value);
				
			const max_value = parseInt(this.max);
			const min_value = parseInt(this.min); // technically this should always be 0
			
			var sum_of_selected_options = 0;
			for (var army_id_here in casualty_selection_options) {
				if (army_id_here === this_army_id_here) {
					continue;
				}
				sum_of_selected_options += parseInt(casualty_selection_options[army_id_here].value);
			}
				
			if (new_value > max_value) {
				new_value = max_value;
			} else if (new_value < min_value) {
				new_value = min_value;
			}
			if (sum_of_selected_options + new_value > select_amount) {
				new_value = select_amount - sum_of_selected_options;
			}

			this.value = `${new_value}`;
			
			var ender_here = "s";
			if (select_amount - (sum_of_selected_options + new_value) == 1) {
				ender_here = "";
			}
			casualty_selection_holder_info.innerText = `Select ${select_amount - (sum_of_selected_options + new_value)} more unit${ender_here}...`;
		
			if (sum_of_selected_options + new_value === select_amount) {
				select_casualties_submit.disabled = false;
				casualty_selection_holder_info.style.display = "none";
			} else {
				select_casualties_submit.disabled = true;
				casualty_selection_holder_info.style.removeProperty("display");
			}
		};
		select_casualties_submit.disabled = true;	
		
		new_army_selection_panel_div.appendChild(new_army_selection_image);
		new_army_selection_panel_div.appendChild(new_army_selection_number_input);
		new_army_selection_panel_div.appendChild(select_min_of_unit_type_button);
		new_army_selection_panel_div.appendChild(select_max_of_unit_type_button);
		select_casualties_section_div.appendChild(new_army_selection_panel_div);

		if (army_to_show_i === casualty_armies_to_show.length - 1) {
			// So last one
			const bounding_rect_at_bottom = (new_army_selection_panel_div.getBoundingClientRect());
			const bounding_rect_at_top = casualty_selection_div.getBoundingClientRect();
			casualty_selection_div.style.height = `${(bounding_rect_at_bottom.bottom - bounding_rect_at_top.top) + 65}px`;
		} 
	}	

	// We may also want to have it so that the weakest units are autoselected. Perhaps a setting for autoselecting weakest/cheapest units
	getMaxOfCasualties();
}
async function submitSelectedCasualties() {
	casualty_selection_div.style.display = "none";
	// TODO actually submit
	var amounts_selected_here = [];
	var armies_selected_here = [];
	for (var army_id_here in casualty_selection_options) {
		amounts_selected_here.push(parseInt(casualty_selection_options[army_id_here].value));
		armies_selected_here.push(army_id_here);
	}	
	

	socket.emit("battle_select_casualties", 
		({
			game: game_id,
			account: account,
			battle_location: current_battle_open,
			armies: armies_selected_here,
			amounts: amounts_selected_here,
			side: open_battle_info["round"] % 2			
		})
	);
}
async function openBattle(battle_location, battle_here) {
	// First check if no attackers/defenders at start of battle (in which case no interface is opened)
	open_battle_info = battle_here;
	console.log(battle_location);

	if (is_current_turn && battle_location in battle_buttons) {
		battle_buttons[battle_location].remove();
		delete battle_buttons[battle_location];
	}

	if (Object.keys(battle_here["attackers"]).length == 0 || (Object.keys(battle_here["defenders"]).length == 0 && Object.keys(battle_here["hit_back_casualties_defender"].length == 0 ))) {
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
			const this_army = battle_info["attackers"][attacker_country][attacker_army_i];
			const new_unit_battle_div = drawUnitSprite(this_army);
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
			const this_army = battle_info["defenders"][defender_country][defender_army_i];
			
			const new_unit_battle_div = drawUnitSprite(this_army);
			defender_section_units_div.appendChild(new_unit_battle_div);
			battle_defender_units_divs[defender_country][battle_info["defenders"][defender_country][defender_army_i]] = new_unit_battle_div;
			
			defender_section_div.appendChild(defender_section_units_div);
		}
		
//	for (var defender_army_i = 0; defender_army_i < battle_info["defenders"][defender_country].length; defender_army_i++) {	
//		const this_army = armies_per_id[battle_info["defenders"][defender_country][defender_army_i]];
//		
//		const new_unit_battle_div = document.createElement("div");
//		const new_unit_battle_image = document.createElement("img");
//		const new_unit_battle_count_text = document.createElement("h5");
//		
//		new_unit_battle_div.classList.add("unitsbattlediv");
//		
//		new_unit_battle_image.src = `static/games/${game_folder}/units/${this_army["owner"]}/${this_army["unit_type"]}.png`;
//		
//		new_unit_battle_count_text.style.position = "absolute";
//		new_unit_battle_count_text.style.left = `${unit_images[this_army["owner"]][this_army["unit_type"]].width/2}px`;
//		new_unit_battle_count_text.style.top = `${(unit_images[this_army["owner"]][this_army["unit_type"]].height/2) - 10}px`;
//		new_unit_battle_count_text.style.color = "#FFFFFF";
//		new_unit_battle_count_text.innerText = this_army["unit_ids"].length;
//		
//		new_unit_battle_div.appendChild(new_unit_battle_count_text);
//		new_unit_battle_div.appendChild(new_unit_battle_image);		
//		
//		defender_section_units_div.appendChild(new_unit_battle_div);
//		battle_defender_units_divs[defender_country][battle_info["defenders"][defender_country][defender_army_i]] = new_unit_battle_div;
//		
//		defender_section_div.appendChild(defender_section_units_div);
//	}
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
	attacker_dice_hits.style.display = "none";
	defender_dice_hits.style.display = "none";

	if (battle_info["round"] % 2 === 0 && country_players[battle_info["attacking_country"]] == account || battle_info["round"] % 2 === 1 && country_players[battle_info["defending_country"]] == account ) { // For now we can have that both cases we continue the battle.
		continue_battle_button.style.display = "flex";
		continue_battle_button.innerText = "Roll";
	} else {
		continue_battle_button.style.display = "none";
	}
	continue_battle_button.onclick = function() {
		console.log(`current_battle_open: ${current_battle_open}`);
		progressBattle(current_battle_open);
	};

	for (var attacker_country in battle_info["casualties_attacker"] ) {	
		casualties_attacker_units_divs[attacker_country] = {};	
		for (var unit_type in battle_info["casualties_attacker"][attacker_country]) {
			const new_unit_battle_div = drawUnitSprite(army_id=-1, owner=attacker_country, unit_type=unit_type, count=battle_info["casualties_attacker"][attacker_country][unit_type]);
			new_unit_battle_div.style.top = "0px";
			attacker_casualty_section.appendChild(new_unit_battle_div);
			casualties_attacker_units_divs[attacker_country][unit_type] = new_unit_battle_div;
		}
	}

	
	for (var defender_country in battle_info["casualties_defender"] ) {
		casualties_defender_units_divs[defender_country] = {};	
		for (var unit_type in battle_info["casualties_defender"][defender_country]) {
			const new_unit_battle_div = drawUnitSprite(army_id=-1, owner=defender_country, unit_type=unit_type, count=battle_info["casualties_defender"][defender_country][unit_type]);
			new_unit_battle_div.style.top = "0px";
			defender_casualty_section.appendChild(new_unit_battle_div);
			casualties_defender_units_divs[defender_country][unit_type] = new_unit_battle_div;
		}
	}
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
		continue_battle_button.style.display = "flex";
		continue_battle_button.innerText = "Battle Over (click to continue)";
		continue_battle_button.onclick = function() {
			endBattle(battle_location);
		};
	} else {
		open_battle_info["round"] += 1;
		if (open_battle_info["round"] % 2 === 0 && country_players[open_battle_info["attacking_country"]] == account || open_battle_info["round"] % 2 === 1 && country_players[open_battle_info["defending_country"]] == account ) { 
			continue_battle_button.style.display = "flex";
			continue_battle_button.innerText = "Roll";
		} else {
			continue_battle_button.style.display = "none";
		}
	}
}

function endBattle(battle_location) {
	battle_holder_div.style.display = "none";
	current_battle_open = -1;
	
	if (Object.keys(battle_buttons).length === 0) {	
		endTurn();
	}
}

function placeDiceRolls(dice_rolls, required_dice_rolls, current_turn) {
	var add_to_div;
	if (current_turn === 0) { // remember if this function is called, this is already the current battle anyways
		add_to_div = attacker_dice_roll_section;
		defender_dice_roll_section.style.removeProperty("transition");
		defender_dice_roll_section.style.opacity = "0";
		defender_dice_hits.style.display = "none";
		attacker_dice_hits.style.removeProperty("display");
	} else {
		add_to_div = defender_dice_roll_section;
		attacker_dice_roll_section.style.removeProperty("transition");
		attacker_dice_roll_section.style.opacity = "0";	
		attacker_dice_hits.style.display = "none";
		defender_dice_hits.style.removeProperty("display");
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
		console.log(`Deleting units: `);
		console.log(units_to_remove);
		var countries_removing_from = [];

		for (var unit_to_remove_i = 0; unit_to_remove_i < units_to_remove.length; unit_to_remove_i++) {
			var unit_to_remove = units_to_remove[unit_to_remove_i];
			
			var from_army = units_per_id[unit_to_remove]["army"];
		
			if (countries_removing_from.indexOf(armies_per_id[from_army]["owner"]) !== -1) {
				countries_removing_from.push(armies_per_id[from_army]["owner"]);
			}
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
					const new_unit_battle_div = drawUnitSprite(army_id=-1, owner=armies_per_id[from_army]["owner"], unit_type=units_per_id[unit_to_remove]["unit_type"], count=1);
					new_unit_battle_div.style.top = "0px";
					attacker_casualty_section.appendChild(new_unit_battle_div);
					casualties_attacker_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] = new_unit_battle_div;
				} else {
					const this_cas_div = casualties_attacker_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]];
					const army_count_here = parseInt(this_cas_div.children[0].innerText);
					console.log(`GETTING ARMY_COUNT HERE: ${army_count_here}`);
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
					const new_unit_battle_div = drawUnitSprite(army_id=-1, owner=armies_per_id[from_army]["owner"], unit_type=units_per_id[unit_to_remove]["unit_type"], count=1);
					new_unit_battle_div.style.top = "0px";
					defender_casualty_section.appendChild(new_unit_battle_div);
					casualties_defender_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]] = new_unit_battle_div;
				} else {
					const this_cas_div = casualties_defender_units_divs[armies_per_id[from_army]["owner"]][units_per_id[unit_to_remove]["unit_type"]];
					const army_count_here = parseInt(this_cas_div.children[0].innerText);
					this_cas_div.children[0].innerText = army_count_here + 1;
				}
			}
		}

		for (var i = 0; i < countries_removing_from.length; i++) {
			calculateUnitCounts(countries_removing_from[i]);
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
