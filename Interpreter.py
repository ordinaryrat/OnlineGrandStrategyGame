# We will:

# 1 - Lexer: Convert code to a series of tokens.
# 2 - Parser: Check for token series validity and will turn into series of commands
# Will need a way to execute this

# Code contains:

# define a variable with 'var', 'static'. static cannot be changed
# can index

class Scope:
    def __init__(self, name):