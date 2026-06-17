async function undoAction(action_num) {
	// Main.py will check if this is a valid move to undo and can return back any failing
	socket.emit("undo_action", 
		({
			game: game_id,
			account: account,
			action_num: action_num
		})
	);
}
function initializePlayerStats() {
	for (const player in player_countries) {
		const this_tr = document.createElement("tr");

		const player_icon = document.createElement("td");
		const player_username = document.createElement("td");
		const countries_flags = document.createElement("td");
		const player_production = document.createElement("td");

		const player_icon_image = document.createElement("img");

		player_username.innerText = player;
		const account_profile_picture_source = `/static/media/profilepictures/${player}.png`;
		
		$.ajax({
			url: account_profile_picture_source,
			type: 'HEAD',
			error: function()
			{
				player_icon_image.src = "/static/media/defaultprofilepicture.png";
			},
			success: function()
			{
				player_icon_image.src = account_profile_picture_source;
			}
		});
	
		player_icon_image.style.height = "30px";
		player_icon.appendChild(player_icon_image);

		for (const country_num in player_countries[player]) {
			const this_country = player_countries[player][country_num];

			const this_flag_image = document.createElement("img");
			
			this_flag_image.style.height = "30px";
			this_flag_image.src = country_flag_images[this_country].src;

			countries_flags.appendChild(this_flag_image);
		}
		
		players_production_table_elements[player] = player_production;

		this_tr.appendChild(player_icon);
		this_tr.appendChild(player_username);
		this_tr.appendChild(countries_flags);
		this_tr.appendChild(player_production);
	
		player_stats_table.appendChild(this_tr);
	}
}
function initializeCountryStats() {
	for (const this_country_i in countries) {
		const this_country = countries[this_country_i];

		const this_tr = document.createElement("tr");
	
		const country_name = document.createElement("td");
		const country_flag = document.createElement("td");
		const country_pu = document.createElement("td");
		const country_production = document.createElement("td");
		const country_unit_count = document.createElement("td");
		const country_unit_value = document.createElement("td");

		country_name.innerText = this_country;
		country_pu.innerText = country_data[this_country]["production"];

		const this_flag_image = document.createElement("img");
		this_flag_image.style.height = "30px";
		this_flag_image.src = country_flag_images[this_country].src;
		country_flag.appendChild(this_flag_image);

		var new_table_elements_dict = {};
		new_table_elements_dict["name"] = country_name;
		new_table_elements_dict["flag"] = country_flag;
		new_table_elements_dict["pu"] = country_pu;
		new_table_elements_dict["production"] = country_production;
		new_table_elements_dict["unit_count"] = country_unit_count;
		new_table_elements_dict["unit_value"] = country_unit_value;

		country_stats_table_elements[this_country] = new_table_elements_dict;

		this_tr.appendChild(country_flag);
		this_tr.appendChild(country_name);
		this_tr.appendChild(country_pu);
		this_tr.appendChild(country_production);
		this_tr.appendChild(country_unit_count);
		this_tr.appendChild(country_unit_value);

		country_stats_table.appendChild(this_tr);
	}
}
function moveToPanel(rightbar_panel) {
	if (rightbar_panel !== "actions") {
		rightbar_panel_actions.style.display = "none"; 
		rightbar_panel_button_actions.style.backgroundColor = "#888888";
	}
	if (rightbar_panel !== "stats") {
		rightbar_panel_stats.style.display = "none"; 
		rightbar_panel_button_stats.style.backgroundColor = "#888888";
	}
	if (rightbar_panel !== "players") {
		rightbar_panel_players.style.display = "none"; 
		rightbar_panel_button_players.style.backgroundColor = "#888888";
	}
	if (rightbar_panel !== "notes") {
		rightbar_panel_notes.style.display = "none"; 
		rightbar_panel_button_notes.style.backgroundColor = "#888888";
	}
	switch (rightbar_panel) {
		case "actions":
			rightbar_panel_actions.style.removeProperty("display");
			rightbar_panel_button_actions.style.backgroundColor = "#666666";
			break;
		case "stats":
			rightbar_panel_stats.style.display = "flex";
			rightbar_panel_button_stats.style.backgroundColor = "#666666";
			break;
		case "players":
			rightbar_panel_players.style.display = "flex";
			rightbar_panel_button_players.style.backgroundColor = "#666666";
			break;
		case "notes":
			rightbar_panel_notes.style.display = "flex";
			rightbar_panel_button_notes.style.backgroundColor = "#666666";
			break;
	}
}
function calculateUnitCounts(country) {
	// Finds total number of units and the total value.
	var total_unit_count = 0;
	var total_unit_value = 0;

	for (const army_id in armies_per_id) {
		if (armies_per_id[army_id]["owner"] === country) {
			const unit_count_here = armies_per_id[army_id]["unit_ids"].length;
			total_unit_count += unit_count_here;
			
			total_unit_value += units_value[armies_per_id[army_id]["unit_type"]] * unit_count_here;
		}
	}

	country_stats_table_elements[country]["unit_count"].innerText = total_unit_count;
	country_stats_table_elements[country]["unit_value"].innerText = total_unit_value;
}

function addToCurrentActionsTaken(action, action_num=-1) {
	const new_action_interface = document.createElement("div");
	new_action_interface.style.height = "80px";
	new_action_interface.style.position = "relative";
	//new_action_interface.style.border = "1px dotted #FFFFFF";

	const new_action_count = document.createElement("h6");
	if (action_num === -1) {
		new_action_count.innerText = current_actions_taken.length;
		action_num = current_actions_taken.length;
	} else {
		new_action_count.innerText = action_num;
	}

	new_action_count.style.color = "#FFFFFF";
	new_action_count.style.position = "absolute";
	new_action_count.style.top = "0px";

	const units_being_moved = document.createElement("div");
	units_being_moved.style.display = "flex";
	units_being_moved.style.alignItems = "center";
	units_being_moved.style.height = "100%";
	units_being_moved.style.left = "5px";
	units_being_moved.style.position = "relative";
	var units_to_draw = {};

	const units_being_moved_to = document.createElement("h6");
	units_being_moved_to.style.color = "#FFFFFF";
	units_being_moved_to.style.position = "absolute";
	units_being_moved_to.style.bottom = "0px";
	units_being_moved_to.style.marginBottom = "0px";

	if (action["type"] === "UNIT_MOVEMENT") {
		const units_moved = action["moved_units"];
		for (const unit_id_num in units_moved) {
			const unit_id = units_moved[unit_id_num];
			
			const unit_type = units_per_id[unit_id]["unit_type"];
			if (units_to_draw[unit_type] === undefined) {
				units_to_draw[unit_type] = 1;
			} else {
				units_to_draw[unit_type] += 1;
			}
		}
		units_being_moved_to.innerText = `moved to ${tile_names[action["to"]]}`;
	} else if (action["type"] === "UNIT_PLACE") {
		units_to_draw = action["placed_units"];
	
		for (var unit_type in units_to_draw) {
			if (units_to_draw[unit_type] === 0) {
				delete units_to_draw[unit_type];
			}
		}

		units_being_moved_to.innerText = `Placed on ${tile_names[action["where"]]}`;
	}
	for (var unit_type in units_to_draw) {
		const new_army_sprite = drawUnitSprite(army_id=-1, owner=current_turn["for"], unit_type=unit_type, count=units_to_draw[unit_type], use_class=false);

		units_being_moved.appendChild(new_army_sprite);
	}
	

	if (is_current_turn) {
		const interface_action = new_action_interface;

		const undo_button = document.createElement("button");
		undo_button.innerText = "Undo";

		undo_button.style.position = "absolute";
		undo_button.style.right = "20px";
		undo_button.style.top = "inherit";

		undo_button.onclick = function() {
			undoAction(parseInt(interface_action.innerText) - 1);	
		};
		
		units_being_moved.appendChild(undo_button);
	}
	
	new_action_interface.appendChild(units_being_moved);
	new_action_interface.appendChild(units_being_moved_to);
	
	new_action_interface.appendChild(new_action_count);
	interface_div_current_actions_taken.prepend(new_action_interface); 	
	current_actions_taken_divs.push(new_action_interface);
}
function removeFromCurrentActionsTaken(action_num) {
	current_actions_taken_divs[action_num].remove();
	current_actions_taken_divs.splice(action_num, 1);

	for (var i = 0; i < current_actions_taken_divs.length; i++) {
		if (i >= action_num) {
			current_actions_taken_divs[i].children[2].innerText = parseInt(current_actions_taken_divs[i].children[2].innerText) - 1; 
		}
	}

	if (current_turn["type"] == "place") {
		interface_div_current_actions_taken.style.top = "150px";
	}
}
