async function openBattle(battle_location, battle_here) {
	// First check if no attackers/defenders at start of battle (in which case no interface is opened)
	if (Object.keys(battle_here["attackers"]).length == 0 || Object.keys(battle_here["defenders"]).length == 0 ) {
		socket.emit("progress_battle", 
			({
				game: game_id,
				account: account,
				battle_location: battle_location
			})
		);
		
		// TODO play sound ?
	} else {
		// Now this means that it is actual battle
		initializeBattlePanel(battle_location, battle_here);
	}
}

function initializeBattlePanel(battle_location, battle_info) {
	battle_holder_div.style.display = "flex";
	current_battle_open = battle_location;
	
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
	for (var attacker_country in battle_info["attackers"]) {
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
			attacker_section_div.appendChild(attacker_section_units_div);
		}
		battle_attacker_images_div.appendChild(attacker_section_div);
	}
	
	battle_defender_images_div.innerHTML = "";
	for (var defender_country in battle_info["defenders"]) {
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
			defender_section_div.appendChild(defender_section_units_div);
		}
		battle_defender_images_div.appendChild(defender_section_div);
	}

	if (battle_info["round"] % 2 === 0 && players_countries[battle_info["attacking_country"]] == account || battle_info["round"] % 2 === 1 && players_countries[battle_info["defending_country"]] == account ) { // For now we can have that both cases we continue the battle.
		continuebattlebutton.style.display = "flex";
	} else {
		continuebattlebutton.style.display = "none";
	}
}