from lexer import lexer, Token

class Parser():
	def __init__(self, tokens, token_contents):
		self.current_token = 0;
		self.tokens = tokens;
		self.token_contents = token_contents;
	
	def parse():
		''' 
			START -> 
			START -> section nextsection
		'''
		if len(self.tokens) <= self.current_token:
			return; # Equivalent to EOF
		else:
			parseSection();
			parseNextSection();
	
	def parseSection():
		pass;
	
	def parseNextSection():
		pass;

# TODO find how data will be stored. Parser should do most of it (rules should be converted to a command list that is quickly relatively executed whenever).

if __name__ == "__main__":
	code_to_lex = "";
	with open("test.rat", 'r') as code_file:
		code_to_lex = (code_file.read());

	tokens, token_contents = lexer(code_to_lex);

	parser = Parser(tokens, token_contents);
