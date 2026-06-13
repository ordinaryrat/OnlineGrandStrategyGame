// Does work for the unit production panel

function calculateRemainingMoney(this_obj) {
	var current_cost_selected = 0;
	
	for (var production_option_selection in unit_production_selected_amounts) {
		current_cost_selected += parseInt(unit_production_selected_amounts[production_option_selection].value) * production_rules[production_option_selection]["cost"];
	}
	console.log((country_data[current_turn["for"]]["production"] - current_cost_selected));
	current_production_amount.innerText = (country_data[current_turn["for"]]["production"] - current_cost_selected);
}

function openProductionPanel() {
	unit_production_panel_open = true;
	unit_production_panel.style.display = "block";
	
	select_production_section.innerHTML = "";
	
	const this_current_country = current_turn["for"];

	unit_production_options = country_data[this_current_country]["production_options"];
	
	const production_options_count = Object.keys(unit_production_options).length;
	const production_column_count = Math.ceil(production_options_count/Math.pow(production_options_count, (1/2.8)));
	for (var production_option in unit_production_options) {
		production_option = unit_production_options[production_option];

		const new_unit_production_div = document.createElement("div");
		new_unit_production_div.classList.add("unitproductionoptiondiv");
		
		const new_unit_production_title = document.createElement("h6");
	
		const new_unit_production_cost_div = document.createElement("div");
		const new_unit_production_cost = document.createElement("h6");
		const new_unit_production_cost_icon = document.createElement("img");
	
		const new_unit_production_image = drawUnitSprite(army_id=-1, owner=this_current_country, unit_type=production_rules[production_option]["image"], count=1);

		// var new_unit_production_selected
	
		if (unit_production_selected_amounts[production_option] === undefined) {
			new_unit_production_selected = document.createElement("input");
			
			new_unit_production_selected.classList.add("getpointerevents");
			new_unit_production_selected.classList.add("productionselectorfield");
			new_unit_production_selected.type = "number";
			console.log(countries_current_purchases[this_current_country][production_option]);	
			if (countries_current_purchases[this_current_country][production_option] === undefined) {
				new_unit_production_selected.value = 0;
			} else {
				new_unit_production_selected.value = countries_current_purchases[this_current_country][production_option];
			}
		
			new_unit_production_selected.onchange = function() {
				var current_selected_amount = parseInt(this.value);
			
				if (current_selected_amount != 0 && !current_selected_amount) {
					current_selected_amount = 0;
				} 
			
				if (current_selected_amount < 0) {
					current_selected_amount = 0;
				}

				var current_cost_selected = 0;
				
				for (var production_option_selection in unit_production_selected_amounts) {
					if (production_option_selection === this_production_option) {
						continue;
					} 
					current_cost_selected += parseInt(unit_production_selected_amounts[production_option_selection].value) * production_rules[production_option_selection]["cost"];
				}
				const max_amount_to_get = Math.floor((country_data[this_current_country]["production"] - current_cost_selected)/production_rules[this_production_option]["cost"]);
				if (current_selected_amount > max_amount_to_get) {
					current_selected_amount = max_amount_to_get;	
				}
				
				this.value = current_selected_amount; 
				current_production_amount.innerText = (country_data[this_current_country]["production"] - current_cost_selected) - (current_selected_amount * production_rules[this_production_option]["cost"]); 
			};

			unit_production_selected_amounts[production_option] = new_unit_production_selected;		
		} else {
			new_unit_production_selected = unit_production_selected_amounts[production_option] 
		}

		new_unit_production_title.style.position = "relative";
		new_unit_production_cost_div.style.position = "relative";
		new_unit_production_image.style.position = "relative";
		
		new_unit_production_cost_div.style.display = "flex";
		new_unit_production_title.style.left = "inherit";
		new_unit_production_cost_div.style.left = "inherit";
		new_unit_production_image.style.left = "inherit";
	
		new_unit_production_cost_div.style.justifyContent = "center";
		new_unit_production_cost_div.style.alignItems = "center";
		
		new_unit_production_title.style.top = "-25px";
		new_unit_production_cost_div.style.top = "-30px";
		new_unit_production_image.style.top = "-115px";
		new_unit_production_image.style.zIndex = "5";

		new_unit_production_cost_icon.src = "/static/media/defaults/ProductionUnitIcon.png"; 
		new_unit_production_cost_icon.style.height = "30px"; 

		new_unit_production_image.children[1].style.height = "30px";	
		new_unit_production_image.children[0].style.top = "-3px";
		new_unit_production_image.children[0].style.left = "54px";

		new_unit_production_cost_div.appendChild(new_unit_production_cost_icon);		
		new_unit_production_cost_div.appendChild(new_unit_production_cost);		
		
		const production_rule_cost = production_rules[production_option]["cost"];
		new_unit_production_title.innerText = production_option;	
		new_unit_production_cost.innerText = production_rule_cost; 

			
		const this_production_option = production_option;
		
			
		new_unit_production_div.appendChild(new_unit_production_title);
		new_unit_production_div.appendChild(new_unit_production_cost_div);
		new_unit_production_div.appendChild(new_unit_production_selected);
		new_unit_production_div.appendChild(new_unit_production_image);
		
		select_production_section.appendChild(new_unit_production_div);
	}
	var column_count_string = "";
	for (var this_i = 0; this_i < production_column_count; this_i++) {
		column_count_string += "auto ";
	}
	select_production_section.style.gridTemplateColumns = column_count_string; 
	unit_production_panel.style.width = `${production_column_count * 108 + 2}px`;
	
	const production_rows_height = 	Math.ceil(production_options_count/production_column_count) * 108 + 50; 
	unit_production_panel.style.height = `${production_rows_height + 60}px`;
	
	current_production_amount.innerText = country_data[this_current_country]["production"];	
	production_amount_section.style.top = `${production_rows_height - 15}px`;

	if (Object.keys(countries_current_purchases[this_current_country]).length > 0) {
		calculateRemainingMoney();
	}
}

function buySelectedUnits() {	
	unit_production_panel_open = false;
	unit_production_panel.style.display = "none";

	const production_bought_unit_amounts = {};
	for (var production_rule in unit_production_selected_amounts) {
		production_bought_unit_amounts[production_rule] = parseInt(unit_production_selected_amounts[production_rule].value);
	}
	console.log(production_bought_unit_amounts);	
	// if (Math.sumPrecise(Object.values(production_bought_unit_amounts)) === 0) {
	//	return;
	//}
	socket.emit("buy_units", 
		({
			game: game_id,
			account: account,
			country: current_turn["for"],
			bought_unit_amounts: production_bought_unit_amounts, 
		})
	);
}

function submitPlaceUnits() {
	unit_place_panel_open = false;
	unit_place_panel.style.display = "none";
	const this_country = current_turn["for"];

	const units_to_place_amounts = {};
	for (var unit_type_here in countries_current_purchases_placement[this_country]) {
		if (placement_selection_options[unit_type_here] === undefined) {
			units_to_place_amounts[unit_type_here] = 0;
		} else {
			units_to_place_amounts[unit_type_here] = parseInt(placement_selection_options[unit_type_here].value);
		}
	}
	if (Math.sumPrecise(Object.values(units_to_place_amounts)) === 0) {
		return;
	}
	socket.emit("place_units", 
		({
			game: game_id,
			account: account,
			country: current_turn["for"],
			place_location: unit_placement_current_location,
			placed_units: units_to_place_amounts, 
		})
	);
}
