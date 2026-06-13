function initializePlayerStats() {
	for (const player in player_countries) {
		const this_tr = document.createElement("tr");

		const player_username = document.createElement("td");
		const countries_flags = document.createElement("td");
		const player_production = document.createElement("td");

		player_username.innerText = player;
		
		for (const country_num in player_countries[player]) {
			const this_country = player_countries[player][country_num];

			const this_flag_image = document.createElement("img");
			
			this_flag_image.style.height = "30px";
			this_flag_image.src = country_flag_images[this_country].src;

			countries_flags.appendChild(this_flag_image);
		}
		
		players_production_table_elements[player] = player_production;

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
