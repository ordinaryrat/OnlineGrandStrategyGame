// Does work for the unit production panel

function openProductionPanel() {
	unit_production_panel_open = true;
	unit_production_panel.style.display = "flex";

	unit_production_options = country_data[current_turn["for"]]["production_options"];

	for (var unit_type in unit_production_options) {
		const new_unit_production_div = document.createElement("div");
		new_unit_production_div.classList.add("unitproductionoptiondiv");

		const new_unit_production_title = document.createElement("h6");
		const new_unit_production_cost = document.createElement("h6");

		new_unit_production_title.innerText = unit_type;	
		new_unit_production_cost.innerText = unit_production_options[unit_type]["cost"];
	
		new_unit_production_div.appendChild(new_unit_production_title);
		new_unit_production_div.appendChild(new_unit_production_cost);

		select_production_section.appendChild(new_unit_production_div);
	} 
}
