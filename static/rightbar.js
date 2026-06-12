function initializePlayerStats() {
	for (const player in player_countries) {
		const this_tr = document.createElement("tr");

		const player_username = document.createElement("td");
		const countries_flags = document.createElement("td");

		player_username.innerText = player;

		for (const country_num in player_countries[player]) {
			const this_country = player_countries[player][country_num];

			const this_flag_image = document.createElement("img");
			
			this_flag_image.style.height = "30px";
			this_flag_image.src = country_flag_images[this_country].src;

			countries_flags.appendChild(this_flag_image);
		}

		this_tr.appendChild(player_username);
		this_tr.appendChild(countries_flags);
	
		player_stats_table.appendChild(this_tr);
	}
}
function initializeCountryStats() {

}
