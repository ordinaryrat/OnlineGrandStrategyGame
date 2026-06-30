from enum import Enum
from re import search

class Token(Enum):
	NUMBER = 0
	STRING = 1
	BOOL = 2
	NULL = 3
	LBRACE = 4
	RBRACE = 5
	LPAREN = 6
	RPAREN = 7
	LBRACK = 8
	RBRACK = 9
	INIT = 10
	RULES = 11
	ELEMENTS = 12
	ARROW = 13
	UNDERSCORE = 14
	VAR = 15 
	COMMA = 16
	SET = 17 
	EQUAL = 18 
	PEQUAL = 19 
	SEQUAL = 20 
	MEQUAL = 21 
	DEQUAL = 22 
	MODEQUAL = 23
	DOLLAR = 24
	EQUALEQUAL = 25
	LESSEQUAL = 26
	GREATEREQUAL = 27
	NOTEQUAL = 28
	AND = 29 
	OR = 30 
	SEMICOLON = 31 
	GREATER = 32 
	LESS = 33 
	LINECOMMENT = 34 
	MULTILINECOMMENT = 35 
	EOF = 36 

token_regex = {
	Token.NUMBER: "(?:[0-9]*)|(?:[0-9]*.[0-9]*)",
	Token.STRING: "(?:\"[^\"\n]*\")|(?:'[^'\n]*')",
	Token.BOOL: "True|False",
	Token.NULL: "NULL",
	Token.LBRACE: "\\{",
	Token.RBRACE: "\\}",
	Token.LPAREN: "\\(",
	Token.RPAREN: "\\)",
	Token.LBRACK: "\\[",
	Token.RBRACK: "\\]",
	Token.INIT: "INIT",
	Token.RULES: "RULES",
	Token.ELEMENTS: "ELEMENTS",
	Token.ARROW: "->",
	Token.UNDERSCORE: "_",
	Token.VAR: "[a-zA-Z_][a-zA-Z_0-9]*",
	Token.COMMA: ",",
	Token.SET: ":",
	Token.EQUAL: "=",
	Token.PEQUAL: "\\+=",
	Token.SEQUAL: "-=",
	Token.MEQUAL: "\\*=",
	Token.DEQUAL: "/=",
	Token.MODEQUAL: "%=",
	Token.DOLLAR: "\\$",
	Token.EQUALEQUAL: "==",
	Token.LESSEQUAL: "<=",
	Token.GREATEREQUAL: ">=",
	Token.NOTEQUAL: "!=",
	Token.AND: "&&",
	Token.OR: "\\|\\|",
	Token.SEMICOLON: ";",
	Token.GREATER: ">",
	Token.LESS: "<",
	Token.LINECOMMENT: "//[^\n]*",
	Token.MULTILINECOMMENT: "/\\*(?:.|[ \n\t])*\\*/",
};

def lexer(input_text):
	''' Typically a lexer would return next token. It seems more efficient here to just grab them all at once initially.'''
	found_tokens = [];
	token_values = [];
	token_positions = []; # Stores line number of tokens 

	text_string = input_text;

	current_line_number = 1;
	
	while len(text_string) > 0:
		# A bit of a shortcut. These are characters that are never going to be part of valid tokens.
		
		while text_string[0] in [' ', '\n', '\t']:
			if text_string[0] == "\n":
				current_line_number += 1;
			text_string = text_string[1:];
			if len(text_string) == 0:
				found_tokens.append(Token.EOF);
				token_values.append("");
				token_positions.append(token_positions[-1]);
				return found_tokens, token_values, token_positions;
		token_options = [];
		token_options_length = [];
		for token in token_regex:
			new_token_option = search(f"^({token_regex[token]})" + "{1}", text_string);
			token_options.append(new_token_option);
			token_options_length.append(0 if not new_token_option else new_token_option.span()[1]);
		max_option_length = max(token_options_length);
		if max_option_length != 0:
			# Because VAR is after keywords for VARS, ELEMENTS, RULES it will not be identified here.
			chosen_option = token_options_length.index(max_option_length); 
			if chosen_option < 34: # As in, not a comment.
				found_tokens.append(Token(chosen_option));
				if chosen_option == 1: # Strings need the quote marks cut off.
					token_values.append(token_options[chosen_option][0]);
				else:
					token_values.append(token_options[chosen_option][0]);
				token_positions.append(current_line_number);
			else:
				current_line_number += token_options[chosen_option][0].count("\n"); 
			text_string = text_string[max_option_length:];	
		else:
			# We should throw an error for invalid tokens. 
			raise Exception(f"LEXICAL ERROR on line {current_line_number}. Invalid character: '{text_string[0]}'");
	
	found_tokens.append(Token.EOF);
	token_values.append("");
	token_positions.append(token_positions[-1]);

	return found_tokens, token_values, token_positions; 
